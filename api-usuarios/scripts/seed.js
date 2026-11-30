// =====================================================================
// scripts/seed.js - DATOS INICIALES de prueba
// ---------------------------------------------------------------------
// Carga dos usuarios de ejemplo (uno por perfil) para poder probar la
// API y la app MVC sin registrar nada a mano.
// Ejecución:  npm run seed
//
// Es idempotente: si el email ya existe, no lo vuelve a crear.
// Requiere SEED_ADMIN_PASSWORD y SEED_OPERADOR_PASSWORD en el .env.
// =====================================================================

// Cargamos las variables de entorno (MONGODB_URI, BCRYPT_SALT_ROUNDS).
require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const conectarBD = require('../config/database');
const Usuario = require('../models/Usuario');
const { SALT_ROUNDS } = require('../config/constantes');

// Datos de prueba. Uno por cada perfil del sistema.
// Las contraseñas NO están en el código: se leen de variables de entorno
// (SEED_ADMIN_PASSWORD y SEED_OPERADOR_PASSWORD, ver .env.example).
const usuariosDemo = [
  {
    nombre: 'Administrador General',
    email: 'admin@demo.com',
    password: process.env.SEED_ADMIN_PASSWORD,
    perfil: 'Administrador',
  },
  {
    nombre: 'Operador Demo',
    email: 'operador@demo.com',
    password: process.env.SEED_OPERADOR_PASSWORD,
    perfil: 'Operador',
  },
];

// Validación: sin contraseñas en el entorno no se crea ningún usuario.
const faltantes = usuariosDemo.filter((u) => !u.password || u.password.length < 6);
if (faltantes.length) {
  console.error('[seed] Faltan contraseñas (mínimo 6 caracteres) en SEED_ADMIN_PASSWORD y SEED_OPERADOR_PASSWORD.');
  process.exit(1);
}

// Función principal asíncrona: conecta, inserta y desconecta.
async function cargarDatosIniciales() {
  // Conectamos a la base de usuarios.
  await conectarBD();

  // for...of permite usar await dentro del bucle (un usuario a la vez).
  for (const datos of usuariosDemo) {
    // Si ya existe, lo saltamos para no duplicar ni fallar por el índice único.
    const yaExiste = await Usuario.exists({ email: datos.email });
    if (yaExiste) {
      console.log(`[seed] Ya existe ${datos.email}, se omite.`);
      continue; // "continue" pasa a la siguiente iteración del bucle.
    }

    // Hasheamos la contraseña igual que en el controlador de registro.
    const passwordHasheada = await bcrypt.hash(datos.password, SALT_ROUNDS);

    await Usuario.create({ ...datos, password: passwordHasheada });
    console.log(`[seed] Creado: ${datos.email} (${datos.perfil})`);
  }

  // Cerramos la conexión: el script termina y no debe quedar abierto.
  await mongoose.disconnect();
  console.log('[seed] Proceso finalizado.');
}

// Ejecutamos y manejamos errores. process.exit(0) = éxito, (1) = error.
cargarDatosIniciales()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('[seed] Error:', error.message);
    process.exit(1);
  });
