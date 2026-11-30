# Diagramas del sistema

Los diagramas están escritos en [Mermaid](https://mermaid.js.org/). GitHub los
renderiza automáticamente; en otros entornos se pueden pegar en
https://mermaid.live.

## 1. Arquitectura general

```mermaid
flowchart LR
    U["Usuario<br/>(navegador)"]

    subgraph MVC["Proyecto 2: Aplicación web principal (Express + EJS)"]
        direction TB
        R["routes/<br/>definición de rutas"]
        M["middlewares/<br/>sesión y perfil, Multer"]
        C["controllers/<br/>lógica de negocio"]
        S["services/<br/>apiUsuarios.js, archivos.js"]
        V["views/ (EJS)<br/>+ public/ (JS, CSS)"]
        R --> M --> C
        C --> V
        C --> S
    end

    subgraph API["Proyecto 1: API REST de usuarios (Express + Mongoose)"]
        direction TB
        AR["routes/"] --> AM["middlewares/<br/>validación, errores"] --> AC["controllers/"]
        AC --> AMo["models/Usuario"]
    end

    DB1[("MongoDB<br/>usuarios_db<br/>colección usuarios")]
    DB2[("MongoDB<br/>tp_negocio<br/>productos, sesiones")]
    CL[("Cloudinary<br/>fotografías")]

    U -- "HTTP (HTML)" --> R
    S -- "HTTP + JSON<br/>(API_USUARIOS_URL)" --> AR
    AMo --> DB1
    C -- "Mongoose" --> DB2
    M -- "express-session<br/>(store)" --> DB2
    C -- "subida y borrado" --> CL
```

**Idea central:** la aplicación MVC nunca accede a la colección de usuarios.
Toda operación sobre usuarios pasa por la API REST (`services/apiUsuarios.js`).
Cada proyecto tiene su propia base de datos.

## 2. Inicio de sesión (secuencia)

```mermaid
sequenceDiagram
    actor U as Usuario
    participant MVC as App MVC
    participant API as API REST
    participant DB as MongoDB (usuarios)

    U->>MVC: POST /login (email, password)
    MVC->>API: POST /api/usuarios/login (JSON)
    API->>DB: findOne({ email }) con password
    DB-->>API: usuario (hash bcrypt)
    API->>API: bcrypt.compare(password, hash)
    alt credenciales válidas y activo
        API-->>MVC: 200 { usuario: { perfil, ... } }
        MVC->>MVC: req.session.regenerate()<br/>guarda _id, nombre, email, perfil
        MVC-->>U: 302 a /
    else credenciales incorrectas
        API-->>MVC: 401
        MVC-->>U: 401 + alerta de error
    else deshabilitado
        API-->>MVC: 403
        MVC-->>U: 403 + alerta de error
    end
```

En cada navegación protegida, el middleware `requiereSesion` vuelve a consultar
`GET /api/usuarios/:id`. Si el usuario fue deshabilitado, la sesión se cierra.

## 3. Modelo de datos (clases)

```mermaid
classDiagram
    class Usuario {
        +ObjectId _id
        +String nombre  (2-100, obligatorio)
        +String email  (único, obligatorio, minúsculas)
        +String password  (hash bcrypt, select:false)
        +String perfil  (Administrador | Operador)
        +Boolean activo  (default true)
        +Date createdAt
        +Date updatedAt
    }

    class Producto {
        +ObjectId _id
        +String codigo  (único, 3-20, mayúsculas)
        +String marca  (obligatorio, máx. 50)
        +String modelo  (obligatorio, máx. 80)
        +Number precio  (obligatorio, >= 0)
        +String descripcion  (máx. 500)
        +String categoria  (enum: Notebook, Celular, Tablet, Monitor, Accesorio, Otro)
        +String fotografia  (URL pública o /uploads/...)
        +String fotografiaId  (public_id en Cloudinary, o null)
        +Date createdAt
        +Date updatedAt
    }

    class Sesion {
        +String _id  (id de sesión)
        +Date expires
        +Object session
    }

    note for Usuario "Base usuarios_db.\nSolo la administra la API REST."
    note for Producto "Base tp_negocio.\nAdministrada por la app MVC."
    note for Sesion "Colección sesiones (connect-mongo)."
```

Los usuarios y los productos no se relacionan en la base: el vínculo es la sesión,
que guarda el `_id` y el perfil del usuario logueado.

## 4. Ciclo de vida de una fotografía

```mermaid
flowchart TD
    A["Formulario con input file<br/>multipart/form-data"] --> B{"Multer<br/>tipo y tamaño"}
    B -- "inválido" --> E1["400 + mensaje en el formulario"]
    B -- "válido" --> C{"¿Cloudinary configurado?"}
    C -- "sí (producción)" --> D1["Subir buffer a Cloudinary<br/>guarda secure_url y public_id"]
    C -- "no (desarrollo)" --> D2["Guardar en public/uploads<br/>guarda /uploads/archivo"]
    D1 --> F["Guardar producto en MongoDB"]
    D2 --> F
    F -- "error al guardar" --> G["Borrar la foto recién subida"]
    F -- "ok" --> H["Mostrar en listado y detalle"]
    H --> I{"¿Reemplazo o baja?"}
    I -- "reemplazo ok" --> J["Borrar la foto anterior<br/>(destroy por public_id o unlink)"]
    I -- "baja" --> K["Borrar foto del producto"]
```
