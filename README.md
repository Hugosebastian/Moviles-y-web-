# CompraVenta — Tecnologías Web y Móviles

Proyecto académico de marketplace desarrollado para la asignatura Tecnologías Web y Móviles de la Universidad de Los Lagos.

## Tecnologías

- Frontend: React + Vite
- Backend: ASP.NET Core Web API (.NET 10)
- Base de datos: PostgreSQL 17
- Servidor: Raspberry Pi 500 con Debian Linux
- Autenticación: JWT
- Pruebas de API: Postman
- Repositorio: GitHub

## Estructura del proyecto

- `frontend/`: interfaz web desarrollada con React.
- `backend/CompraVenta.Api/`: API REST desarrollada en C#.
- `Postman/`: colección de pruebas de los endpoints.
- `Minutas/`: documentación de reuniones y avances.
- Archivos SQL: scripts y materiales de base de datos.

## Funcionalidades desarrolladas

- Registro e inicio de sesión de usuarios.
- Autenticación con JWT.
- Consulta y actualización de perfil.
- Consulta de categorías.
- Registro y consulta de empresas.
- Creación, consulta, edición y eliminación lógica de publicaciones.
- Panel de administración.
- Bloqueo y reactivación de cuentas de usuarios.
- Comunicación entre React y la API de la Raspberry Pi.
- Persistencia de información en PostgreSQL.

## Ejecutar frontend

Requisitos: Node.js y npm.

Desde la carpeta `frontend/`:

```bash
npm ci
npm run dev
```

Crear un archivo `frontend/.env` con:

```env
VITE_API_URL=http://IP_DE_LA_RASPBERRY:5000/api
```

## Ejecutar backend

Requisitos: .NET SDK 10 y PostgreSQL.

Desde `backend/CompraVenta.Api/`:

```bash
dotnet restore
dotnet run
```

Configurar la conexión a PostgreSQL y la clave JWT mediante .NET User Secrets o variables de entorno.

Consultar `backend/CompraVenta.Api/appsettings.Example.json` para identificar los parámetros requeridos.

No publicar contraseñas, claves JWT ni cadenas de conexión reales.

## Estado de verificación

- Compilación de frontend con Vite: exitosa.
- Compilación de backend con .NET 10: exitosa.
- Inicio de sesión desde React hacia la API de Raspberry Pi: verificado.
- Pruebas CRUD completas mediante Postman: pendientes de documentar.

## Universidad

Universidad de Los Lagos.

Asignatura: Tecnologías Web y Móviles.
