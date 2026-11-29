# MotorFix - Gestión de Taller Mecánico

Práctica intermodular **AD + DI** (2º DAM). Aplicación web MVC con peticiones AJAX (`fetch`),
servicios web PHP que responden JSON, modelos POO con PDO Singleton y autenticación por `auth_key`.

## Instalación

1. Importar `sql/motorfix.sql` en MySQL/MariaDB (crea la BD `motorfix` con datos de prueba).
2. Copiar `backend/.env.example` a `backend/.env` y poner las credenciales de la BD.
3. Abrir `index.php` (redirige a `frontend/index.html`).

### Usuarios de prueba (contraseña: `password`)

| Rol | Email |
|---|---|
| Administrador | admin@motorfix.es |
| Oficina | oficina@motorfix.es |
| Mecánico | carlos@motorfix.es |
| Cliente | laura@cliente.es |

## Estructura

```
backend/
  model/        Conexion (Singleton PDO), Usuario, Cliente, Vehiculo, Cita, Factura
  controller/   *_sw.php (servicios web), control_acceso.php (valida auth_key), respuesta.php
frontend/
  index.html, auth.html, panel.html   Vistas (HTML + css/style.css)
  js/model/        session (auth_key en local/sessionStorage), api (fetch), validator
  js/view/         feedback (toasts, modales, confirmación, carga, ficha de detalle), controls (pestañas y formularios),
                   widgets (selects, contraseñas, números, año, color y fecha/hora personalizados), table
  js/view/components/   Plantilla de cada panel: cliente, oficina, mecanico, admin
  js/controller/   Controlador de cada vista: auth, cliente, oficina, mecanico, admin
  js/main.js       Enrutador SPA del panel según el rol
sql/motorfix.sql   Esquema y datos de prueba
```

## Diagramas

- Esquema entidad-relación: [`res/Esquema_Entidad_Relacion_MotorFix.svg`](res/Esquema_Entidad_Relacion_MotorFix.svg)
- Diagrama de clases UML: [`res/Diagrama_Clases_UML_MotorFix.svg`](res/Diagrama_Clases_UML_MotorFix.svg)

![Esquema E-R](res/Esquema_Entidad_Relacion_MotorFix.svg)

![Diagrama de clases UML](res/Diagrama_Clases_UML_MotorFix.svg)

## Servicios web

Todas las peticiones son `POST` con cuerpo JSON `{ action, auth_key, data }` y responden:

```json
{ "success": true, "msg": "Operación realizada con éxito", "data": [] }
```

### Paginación de servidor

Los listados (`get` y `pendientes`) admiten `paginated`, `page`, `offset` (registros por página) y `filters`
(`texto` para la búsqueda y filtros como `estado`, `pagada` o `rol`). El modelo aplica `LIMIT` en la consulta
y la respuesta añade los datos del paginador:

```json
{ "success": true, "msg": "Listado de citas.", "data": [ ... ], "total": 32, "page": 2, "pages": 4, "offset": 10 }
```

Sin `paginated` se devuelve la lista completa (se usa para rellenar los desplegables).

| Servicio | Acciones | Roles |
|---|---|---|
| `auth_sw.php` | login, registro, logout | público |
| `usuario_sw.php` | get, insert, update (rol/activo), delete, metricas / mecanicos | admin / oficina |
| `cliente_sw.php` | get, insert, update, delete | admin, oficina |
| `vehiculo_sw.php` | get, insert, update, delete | cliente (solo los suyos), admin, oficina |
| `cita_sw.php` | get, insert, update, trabajo, cancelar, delete | según rol |
| `factura_sw.php` | get, pendientes, generar, pagar | cliente (solo las suyas), admin, oficina |

## Funcionalidad por rol

- **Cliente:** registro público, gestión de sus vehículos, solicitud de cita online, seguimiento del estado y consulta de facturas.
- **Oficina:** CRUD de clientes y vehículos, validación de citas y asignación de mecánico, generación de facturas y control de cobro.
- **Mecánico:** hoja de trabajo con sus citas; actualiza el estado e imputa horas y materiales.
- **Administrador:** métricas del taller, alta de empleados, asignación de roles y activación de cuentas. Puede entrar también a los paneles de oficina y mecánico.

## Seguridad

- Contraseñas cifradas con `password_hash()` (BCrypt) y comprobadas con `password_verify()`.
- Todas las consultas usan sentencias preparadas de PDO.
- `auth_key`: hash SHA-256 (usuario + fecha + frase aleatoria) guardado en BD con fecha de caducidad (8 h).
  Se valida en cada servicio web mediante `control_acceso.php`; el logout lo invalida.

## Facturación

Al finalizar una cita, oficina genera la factura: mano de obra (horas × coste/hora) + repuestos = subtotal,
IVA 21 % y total. Una cita facturada ya no se puede modificar.

## Gestión del proyecto

Tablero Trello: ver `res/trello.txt`.
