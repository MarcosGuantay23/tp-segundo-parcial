# API REST de Usuarios: documentación de endpoints

Proyecto 1 del TP Integrador (`api-usuarios/`). Administra los usuarios del sistema
y valida sus credenciales. Intercambia información en JSON.

- **Base local:** `http://localhost:3000`
- **Base en Render:** la URL pública del servicio, por ejemplo `https://api-usuarios.onrender.com`
- **Prefijo de los recursos:** `/api/usuarios`
- **Autenticación:** no se usa JWT ni tokens (alcance del TP). El control de acceso por
  perfil lo hace la aplicación MVC.

## Modelo de datos (`usuarios`)

| Campo       | Tipo    | Reglas                                                              |
|-------------|---------|---------------------------------------------------------------------|
| `_id`       | ObjectId| Generado por MongoDB                                                |
| `nombre`    | String  | Obligatorio, 2 a 100 caracteres                                     |
| `email`     | String  | Obligatorio, formato de email, **único**, se guarda en minúsculas   |
| `password`  | String  | Obligatorio al registrar, mínimo 6 caracteres. Se guarda **hasheada con bcrypt** y nunca se devuelve |
| `perfil`    | String  | `Administrador` u `Operador`                                        |
| `activo`    | Boolean | `true` habilitado, `false` deshabilitado (baja lógica). Por defecto `true` |
| `createdAt` / `updatedAt` | Date | Generados automáticamente                             |

Ejemplo de usuario en las respuestas (sin `password`):

```json
{
  "_id": "6650f0c2a1b2c3d4e5f60718",
  "nombre": "Administrador General",
  "email": "admin@demo.com",
  "perfil": "Administrador",
  "activo": true,
  "createdAt": "2026-11-20T14:03:11.000Z",
  "updatedAt": "2026-11-20T14:03:11.000Z"
}
```

## Resumen de endpoints

| Método   | Endpoint                 | Funcionalidad                       | Éxito | Errores posibles            |
|----------|--------------------------|-------------------------------------|-------|-----------------------------|
| `GET`    | `/`                      | Estado del servicio (health check)  | 200   | -                           |
| `POST`   | `/api/usuarios`          | Registrar un usuario                | 201   | 400, 409                    |
| `POST`   | `/api/usuarios/login`    | Validar credenciales                | 200   | 400, 401, 403               |
| `GET`    | `/api/usuarios`          | Listar usuarios (con filtros)       | 200   | 400                         |
| `GET`    | `/api/usuarios/:id`      | Consultar un usuario                | 200   | 400, 404                    |
| `PUT`    | `/api/usuarios/:id`      | Modificar un usuario (parcial)      | 200   | 400, 404, 409               |
| `DELETE` | `/api/usuarios/:id`      | Deshabilitar un usuario (baja lógica) | 200 | 400, 404                    |

Los endpoints de `PUT` y `DELETE` también sirven para habilitar y deshabilitar
(`PUT` con `{ "activo": true }` o `{ "activo": false }`).

## Formato de errores

Todos los errores tienen el mismo formato JSON:

```json
{ "error": "Datos inválidos", "detalles": ["email: formato de correo electrónico inválido"] }
```

`detalles` aparece solo en errores de validación. Los errores 500 no muestran detalles técnicos.

---

## GET /

Health check: confirma que el servicio está activo (útil para Render).

**Respuesta 200**
```json
{ "servicio": "API REST de Usuarios", "version": "1.0.0", "estado": "activo" }
```

---

## POST /api/usuarios

Registra un usuario. Valida los datos, controla que el email no esté repetido y
guarda la contraseña hasheada con bcrypt.

**Body (JSON)**
```json
{
  "nombre": "Ana Pérez",
  "email": "ana@ejemplo.com",
  "password": "Secreta123",
  "perfil": "Operador",
  "activo": true
}
```

| Campo      | Obligatorio | Regla                                   |
|------------|-------------|-----------------------------------------|
| `nombre`   | Sí          | 2 a 100 caracteres                      |
| `email`    | Sí          | Formato de email; único (se ignora mayúsculas) |
| `password` | Sí          | Mínimo 6 caracteres                     |
| `perfil`   | Sí          | `Administrador` o `Operador`            |
| `activo`   | No          | Booleano; por defecto `true`            |

**201 Created**
```json
{ "mensaje": "Usuario registrado correctamente", "usuario": { "_id": "...", "nombre": "Ana Pérez", "email": "ana@ejemplo.com", "perfil": "Operador", "activo": true } }
```

**400 Bad Request**: datos incompletos o inválidos. Ejemplo:
```json
{ "error": "Datos inválidos", "detalles": ["password: debe ser un texto de al menos 6 caracteres", "perfil: debe ser uno de: Administrador, Operador"] }
```

**409 Conflict**: el email ya existe.
```json
{ "error": "Ya existe un usuario registrado con ese email" }
```

---

## POST /api/usuarios/login

Valida credenciales. No devuelve token: devuelve los datos del usuario para que la
aplicación MVC los guarde en la sesión.

**Body (JSON)**
```json
{ "email": "admin@demo.com", "password": "contraseña-del-admin" }
```

**200 OK**
```json
{ "mensaje": "Login exitoso", "usuario": { "_id": "...", "nombre": "Administrador General", "email": "admin@demo.com", "perfil": "Administrador", "activo": true } }
```

**400**: falta email o password.
**401**: email inexistente o contraseña incorrecta. El mensaje es genérico a propósito:
```json
{ "error": "Credenciales inválidas" }
```
**403**: credenciales correctas pero usuario deshabilitado:
```json
{ "error": "El usuario se encuentra deshabilitado" }
```

---

## GET /api/usuarios

Lista usuarios ordenados por nombre. Todos los filtros son opcionales.

| Query param | Valores                         | Descripción                              |
|-------------|---------------------------------|------------------------------------------|
| `q`         | texto                           | Busca en nombre o email (sin distinguir mayúsculas) |
| `perfil`    | `Administrador` / `Operador`    | Filtra por perfil                        |
| `activo`    | `true` / `false`                | Filtra por estado                        |

Ejemplo: `GET /api/usuarios?q=ana&activo=true`

**200 OK**
```json
{ "total": 2, "usuarios": [ { "_id": "...", "nombre": "...", "email": "...", "perfil": "...", "activo": true } ] }
```

**400**: `perfil` con un valor no permitido.

---

## GET /api/usuarios/:id

**200 OK**: `{ "usuario": { ... } }`
**400**: el ID no tiene formato de ObjectId (24 caracteres hexadecimales).
```json
{ "error": "El identificador \"abc\" no es un ID válido" }
```
**404**: no existe el usuario.
```json
{ "error": "Usuario no encontrado" }
```

---

## PUT /api/usuarios/:id

Modificación parcial: solo se actualizan los campos enviados. Si se envía
`password`, se vuelve a hashear. Acepta las mismas reglas que el alta.

**Body (JSON), todos los campos son opcionales, al menos uno es obligatorio**
```json
{ "nombre": "Ana P. Gómez", "email": "ana.gomez@ejemplo.com", "password": "NuevaClave1", "perfil": "Administrador", "activo": false }
```

**200 OK**: `{ "mensaje": "Usuario actualizado correctamente", "usuario": { ... } }`

**400**: no se envió ningún campo permitido, o algún valor es inválido.
```json
{ "error": "No se enviaron campos para actualizar", "detalles": ["Campos permitidos: nombre, email, password, perfil, activo"] }
```
**404**: no existe el usuario.
**409**: el email pertenece a otro usuario.

---

## DELETE /api/usuarios/:id

Baja lógica: el documento no se borra, se marca `activo: false`. Para volver a
habilitarlo: `PUT /api/usuarios/:id` con `{ "activo": true }`.

**200 OK**
```json
{ "mensaje": "Usuario deshabilitado correctamente (baja lógica)", "usuario": { "activo": false, "...": "..." } }
```
**400**: ID inválido. **404**: no existe el usuario.

---

## Códigos HTTP utilizados

| Código | Significado en esta API                                  |
|--------|----------------------------------------------------------|
| 200    | Operación correcta                                       |
| 201    | Usuario registrado                                       |
| 400    | Datos incompletos, inválidos o ID mal formado            |
| 401    | Credenciales incorrectas                                 |
| 403    | Usuario deshabilitado                                    |
| 404    | Recurso o ruta inexistente                               |
| 409    | Email duplicado                                          |
| 500    | Error interno (sin detalle técnico en la respuesta)      |

## Pruebas

La colección de Postman `postman/TP-Integrador-API-Usuarios.postman_collection.json`
contiene todas las solicitudes anteriores, con casos correctos e incorrectos y
aserciones automáticas. Instrucciones en el README.
