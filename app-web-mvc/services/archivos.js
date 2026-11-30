// =====================================================================
// services/archivos.js - OPERACIONES sobre las fotografías de productos
// ---------------------------------------------------------------------
// Un "servicio" agrupa lógica reutilizable que no es ni ruta ni vista.
// Acá se concentra todo lo relativo al almacenamiento de fotos:
//   guardarFotografia()     -> sube la foto (Cloudinary o disco local)
//   borrarFotografia()      -> elimina la foto asociada a un producto
//   descartarArchivoSubido()-> limpia un archivo local que quedó huérfano
//
// El objeto "foto" que manejan estas funciones tiene la forma:
//   { fotografia: "https://... o /uploads/...", fotografiaId: "public_id" | null }
// =====================================================================

const fs = require('fs');
const path = require('path');
const { cloudinary, usaCloudinary, CARPETA } = require('../config/cloudinary');
const { CARPETA_UPLOADS } = require('../config/multer');

// Sube una foto y devuelve la referencia que se guarda en MongoDB.
// - Cloudinary: envía el buffer en memoria y devuelve la URL segura y el public_id.
// - Disco local: Multer ya guardó el archivo; devolvemos su ruta pública.
async function guardarFotografia(file) {
  if (!usaCloudinary()) {
    return { fotografia: '/uploads/' + file.filename, fotografiaId: null };
  }

  try {
    const resultado = await new Promise((resolve, reject) => {
      const envio = cloudinary.uploader.upload_stream(
        { folder: CARPETA, resource_type: 'image' },
        (error, respuesta) => (error ? reject(error) : resolve(respuesta))
      );
      envio.end(file.buffer);
    });
    return { fotografia: resultado.secure_url, fotografiaId: resultado.public_id };
  } catch (error) {
    // Error de red o credenciales: el mensaje se muestra al usuario en el formulario.
    console.error('[archivos] Error al subir a Cloudinary:', error.message);
    const err = new Error('No se pudo subir la fotografía a la nube. Intentá nuevamente.');
    err.paraUsuario = true;
    throw err;
  }
}

// Borra la foto asociada a un producto.
// Recibe { fotografia, fotografiaId } tal como están guardados en la base.
// Es "best effort": si la foto ya no existe, no se considera error.
async function borrarFotografia(foto) {
  if (!foto || !foto.fotografia) return;

  // 1) Foto en Cloudinary: se borra por public_id.
  if (foto.fotografiaId) {
    try {
      await cloudinary.uploader.destroy(foto.fotografiaId, { resource_type: 'image' });
    } catch (error) {
      console.error('[archivos] No se pudo borrar la foto de Cloudinary:', error.message);
    }
    return;
  }

  // 2) Foto local (desarrollo o registros anteriores a Cloudinary).
  // Solo actuamos sobre rutas dentro de /uploads: nunca se borra una imagen
  // por defecto ni un archivo ajeno.
  if (!foto.fotografia.startsWith('/uploads/')) return;

  // path.basename evita rutas con "../" (path traversal): solo se usa el nombre del archivo.
  const rutaFisica = path.join(CARPETA_UPLOADS, path.basename(foto.fotografia));
  await fs.promises.unlink(rutaFisica).catch((error) => {
    // ENOENT = el archivo no existe: se ignora. Otros errores se registran.
    if (error.code !== 'ENOENT') {
      console.error('[archivos] No se pudo borrar la foto local:', error.message);
    }
  });
}

// Limpia un archivo recibido por Multer que no llegó a usarse (por ejemplo,
// si la validación de la base falló). En memoria no hay nada que borrar.
async function descartarArchivoSubido(file) {
  if (file && file.path) {
    await fs.promises.unlink(file.path).catch(() => {});
  }
}

module.exports = { guardarFotografia, borrarFotografia, descartarArchivoSubido };
