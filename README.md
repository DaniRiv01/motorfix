# MotorFix

Sistema de gestión para el taller mecánico MotorFix.

## Estructura

```
Backend/                 Servidor (PHP)
├── .env                 Configuración (no se sube, ver .env.example)
├── config/              Configuración y conexión a BD
├── models/              Modelo: una clase por entidad
├── controllers/         Controlador: servicios web *_sw.php
├── views/               Vista: respuesta JSON estándar
└── database/            Script SQL

Frontend/                Cliente (HTML, CSS, JS)
├── views/               Vista: páginas HTML
├── css/                 Estilos
├── js/models/           Modelo: peticiones fetch a los servicios web
├── js/controllers/      Controlador de vista: eventos y DOM
└── assets/img/          Imágenes
```

## Puesta en marcha

1. Copiar `Backend/.env.example` a `Backend/.env` y completar las credenciales de MySQL/MariaDB.
2. Importar el script `Backend/database/motorfix.sql`.
3. Abrir `Frontend/views/auth.html` (o `Frontend/`) desde el servidor web.

## Cuentas iniciales de prueba

Contraseña común: `MotorFix1`

- **Administrador:** `admin@motorfix.com`
- **Oficina:** `oficina@motorfix.com`
- **Mecánico:** `mecanico@motorfix.com`
- **Cliente:** registro público desde la pantalla de acceso.
