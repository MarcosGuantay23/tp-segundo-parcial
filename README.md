# TP Integrador: Programación III

## Despliegue en Producción (Render)

El sistema está publicado en Render y se puede probar directamente desde estos enlaces:

| Recurso | Enlace |
|---------|--------|
| **Aplicación Web MVC (principal)** | https://app-web-mvc.onrender.com |
| **API REST de Usuarios** | https://api-usuarios-rhsj.onrender.com |
| **Endpoint de Usuarios** | https://api-usuarios-rhsj.onrender.com/api/usuarios |

### Credenciales de prueba (demo)

| Perfil | Email | Contraseña | Permisos |
|--------|-------|------------|----------|
| **Administrador** | `admin@demo.com` | `Admin123` | Gestión completa de productos y usuarios |
| **Operador** | `operador@demo.com` | `Operador123` | Gestión de productos; sin acceso al módulo de usuarios |

> **Nota sobre los tiempos de respuesta:** las instancias gratuitas de Render se suspenden tras
> 15 minutos sin tráfico. La primera carga después de ese período puede tardar entre **40 y 50
> segundos** mientras los servicios se reactivan.
>
> Las **imágenes de los productos se almacenan en Cloudinary**, por lo que se conservan aunque
> los servicios se reinicien o se vuelvan a desplegar.

Sistema web de gestión de **productos tecnológicos** formado por dos proyectos
independientes que se comunican por HTTP con JSON:

## Enlaces en Producción (Render)

- **Aplicación Web Principal (MVC):** https://app-web-mvc.onrender.com
- **API REST de Usuarios:** https://api-usuarios-rhsj.onrender.com
- **Credenciales de acceso rápido (Demo):**
  - **Administrador:** `admin@demo.com` / `Admin123`
  - **Operador:** `operador@demo.com` / `Operador123`

> **Nota:** en el plan gratuito de Render, la primera carga tras 15 minutos de inactividad puede
> demorar unos **40–50 segundos** mientras despiertan ambos servicios.

| Proyecto | Carpeta | Descripción | Puerto local |
|----------|---------|-------------|--------------|
| **1. API REST de usuarios** | `api-usuarios/` | Registro, login, consulta, modificación y deshabilitación de usuarios | 3000 |
| **2. Aplicación web principal** | `app-web-mvc/` | Panel MVC (Express + EJS + Bootstrap) para gestionar productos con fotos | 3001 |

```
Usuario → App web MVC (sesión, perfiles, productos) → API REST (usuarios)
             │                                      │
             ├─ MongoDB tp_negocio (productos, sesiones)
             └─ Cloudinary (fotografías)            └─ MongoDB usuarios_db
```

Documentación adicional:

- [`docs/API.md`](docs/API.md): endpoints, cuerpos de solicitud, respuestas y códigos de error.
- [`docs/DIAGRAMAS.md`](docs/DIAGRAMAS.md): arquitectura, secuencia de login, modelo de datos y ciclo de la fotografía.
- [`postman/TP-Integrador-API-Usuarios.postman_collection.json`](postman/TP-Integrador-API-Usuarios.postman_collection.json): colección de pruebas de la API.

## Requisitos

- Node.js 18.11 o superior
- MongoDB local (`mongodb://127.0.0.1:27017`) o una cuenta de MongoDB Atlas
- Cuenta de Cloudinary (plan gratuito) para las fotografías en la nube. Sin esas
  credenciales, la app guarda las fotos en `app-web-mvc/public/uploads` (solo para desarrollo).

## Instalación y ejecución en local

Ejecutar en este orden.

### 1. API REST de usuarios

```bash
cd api-usuarios
npm install
cp .env.example .env        # en Windows: copy .env.example .env
```

Completar `.env` (ver la tabla de variables más abajo). Como mínimo:
`MONGODB_URI`, `SEED_ADMIN_PASSWORD` y `SEED_OPERADOR_PASSWORD`.

```bash
npm run seed    # crea admin@demo.com y operador@demo.com con las contraseñas del .env
npm start       # levanta la API en http://localhost:3000
```

Verificación: abrir `http://localhost:3000`, debe responder `"estado": "activo"`.

### 2. Aplicación web principal

En otra terminal:

```bash
cd app-web-mvc
npm install
cp .env.example .env
```

Completar `.env`: `MONGODB_URI`, `SESSION_SECRET` y, si se usa Cloudinary, sus tres credenciales.
Para la API local, `API_USUARIOS_URL=http://localhost:3000/api/usuarios` ya viene configurado.

```bash
npm run seed    # opcional: carga productos de ejemplo (sin fotos)
npm start       # levanta la app en http://localhost:3001
```

Ingresar con `admin@demo.com` (perfil Administrador) o `operador@demo.com` (perfil Operador)
y la contraseña definida en `SEED_*`.

## Variables de entorno

Cada proyecto tiene su `.env.example`. El archivo `.env` real **nunca** se sube a Git
(está en `.gitignore`).

### api-usuarios

| Variable | Descripción |
|----------|-------------|
| `PORT` | Puerto de la API (en Render lo asigna la plataforma) |
| `MONGODB_URI` | Conexión a la base de **usuarios** (`usuarios_db`) |
| `BCRYPT_SALT_ROUNDS` | Rondas de bcrypt (recomendado 10) |
| `SEED_ADMIN_PASSWORD` | Contraseña del administrador de prueba (solo para `npm run seed`) |
| `SEED_OPERADOR_PASSWORD` | Contraseña del operador de prueba (solo para `npm run seed`) |

### app-web-mvc

| Variable | Descripción |
|----------|-------------|
| `PORT` | Puerto de la aplicación |
| `MONGODB_URI` | Conexión a la base de la **entidad principal** (`tp_negocio`). También guarda las sesiones |
| `SESSION_SECRET` | Clave para firmar la cookie de sesión. Usar una cadena larga y aleatoria |
| `API_USUARIOS_URL` | URL base de la API de usuarios (`.../api/usuarios`) |
| `NODE_ENV` | `production` en Render (activa cookies seguras) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Credenciales de Cloudinary |
| `CLOUDINARY_FOLDER` | Carpeta de las fotos en Cloudinary (opcional) |

## Funcionalidades

- **Sesión:** login validado contra la API, logout, sesión persistente en MongoDB
  (no se pierde al reiniciar el servidor) y expiración a las 2 horas.
- **Control de acceso:** el Administrador gestiona usuarios; el Operador gestiona productos.
  Un usuario deshabilitado pierde el acceso en su siguiente navegación.
- **Usuarios (Administrador):** listado con filtros, alta, modificación, habilitación y
  deshabilitación. Todo se hace consumiendo la API REST. Alta y edición piden
  "Reingresar contraseña".
- **Productos (Administrador y Operador):** CRUD completo, búsqueda dinámica con Fetch API,
  fotografías con vista previa.
- **Fotografías:** JPG, PNG o WEBP de hasta 2 MB. Se validan en el navegador y en el servidor
  (Multer). En Cloudinary se guardan la URL y el `public_id`. Al reemplazar o eliminar un
  producto, la foto anterior se borra de la nube (o del disco en desarrollo).

## Datos de prueba

- `api-usuarios`: `npm run seed` crea un administrador y un operador. Sus contraseñas son
  las de `SEED_ADMIN_PASSWORD` y `SEED_OPERADOR_PASSWORD`; no están en el código.
- `app-web-mvc`: `npm run seed` carga 7 productos de ejemplo sin foto.
- Las credenciales de la instalación publicada en Render están en la sección
  [Despliegue en Producción (Render)](#despliegue-en-producción-render).

## Pruebas de la API con Postman

1. Importar `postman/TP-Integrador-API-Usuarios.postman_collection.json` en Postman.
2. En las variables de la colección, completar `adminPassword` y `operadorPassword`
   (los mismos valores de `SEED_*`). Para la API publicada, cambiar `host` por
   `https://api-usuarios-rhsj.onrender.com`.
3. Ejecutar la colección completa con el Runner. Las 27 solicitudes incluyen casos
   correctos (201, 200) e incorrectos (400, 401, 403, 404, 409) con aserciones.

## Estructura del repositorio

```
api-usuarios/
  config/         conexión a MongoDB y constantes
  controllers/    lógica de usuarios
  middlewares/    validaciones y manejo de errores
  models/         esquema Usuario (Mongoose)
  routes/         definición de endpoints
  scripts/        seed de usuarios
app-web-mvc/
  config/         Multer, Cloudinary, constantes, conexión a MongoDB
  controllers/    auth, home, usuarios y productos
  middlewares/    requiereSesion, permitirPerfiles, subida de fotos
  models/         esquema Producto
  routes/         rutas públicas, de usuarios y de productos
  services/       apiUsuarios.js (cliente HTTP) y archivos.js (fotos)
  views/          EJS (login, dashboard, usuarios, productos)
  public/         CSS, JavaScript, imágenes
  scripts/        seed de productos
docs/             documentación de la API y diagramas
postman/          colección de pruebas
```

## Configuración del despliegue en Render

Se publican **dos Web Services** y una base en **MongoDB Atlas**.

**API de usuarios**
- Root directory: `api-usuarios`. Build command: `npm install`. Start command: `npm start`.
- Variables: `MONGODB_URI` (Atlas, base `usuarios_db`), `BCRYPT_SALT_ROUNDS`.

**Aplicación web**
- Root directory: `app-web-mvc`. Build command: `npm install`. Start command: `npm start`.
- Variables: `MONGODB_URI` (Atlas, base `tp_negocio`), `SESSION_SECRET`, `NODE_ENV=production`,
  `API_USUARIOS_URL=https://api-usuarios-rhsj.onrender.com/api/usuarios`, y las tres `CLOUDINARY_*`.
- URL pública de la aplicación: https://app-web-mvc.onrender.com

El disco de Render es temporal: por eso las fotos van a Cloudinary y no al disco del servidor.
Las sesiones van a MongoDB, así que sobreviven a los reinicios.

## Usuarios y permisos

| Perfil | Productos | Usuarios |
|--------|-----------|----------|
| Administrador | Sí | Sí |
| Operador | Sí | No (403) |

El control de acceso por perfil se aplica en la aplicación MVC. La API no usa tokens,
según la consigna del TP.
