// =====================================================================
// config/cloudinary.js - ALMACENAMIENTO de fotografías en la nube
// ---------------------------------------------------------------------
// En Render el disco del servidor es TEMPORAL: un archivo subido a
// public/uploads se pierde en el próximo reinicio o deploy. Por eso las
// fotos se guardan en Cloudinary, y en MongoDB solo se registra la URL
// pública (fotografia) y el public_id (fotografiaId) para poder borrarla.
//
// Si NO hay credenciales de Cloudinary, la aplicación usa el disco local
// (public/uploads) para facilitar el desarrollo. Esa modalidad NO es la
// que se usa en la nube.
// =====================================================================

const cloudinary = require('cloudinary').v2;

// Variables de entorno necesarias (ver .env.example):
//   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
const configurado = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (configurado) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true, // URLs https
  });
}

// Carpeta dentro de Cloudinary donde se guardan las fotos de productos.
const CARPETA = process.env.CLOUDINARY_FOLDER || 'tp-integrador/productos';

// true -> subir a Cloudinary; false -> disco local (solo desarrollo).
function usaCloudinary() {
  return configurado;
}

module.exports = { cloudinary, usaCloudinary, CARPETA };
