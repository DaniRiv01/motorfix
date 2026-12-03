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

1. Copiar `Backend/.env.example` a `Backend/.env` y rellenar los datos de la BD.
2. Importar el script de `Backend/database/`.
3. Abrir `Frontend/` desde el servidor web.
