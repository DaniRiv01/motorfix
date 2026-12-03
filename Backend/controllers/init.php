<?php
/**
 * Inicialización común de todos los servicios web.
 * Carga la configuración, los modelos y recoge los parámetros del fetch.
 */
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config/Conexion.php';
require_once __DIR__ . '/../views/Respuesta.php';

spl_autoload_register(function ($clase) {
    $archivo = __DIR__ . '/../models/' . $clase . '.php';
    if (is_file($archivo)) {
        require_once $archivo;
    }
});

// Cualquier excepción no capturada se devuelve como JSON de error
set_exception_handler(function ($e) {
    if ($e instanceof PDOException) {
        Respuesta::error($e->getCode() == 23000
            ? 'Operación no permitida: hay datos duplicados o relacionados.'
            : 'Error de base de datos.');
    }
    Respuesta::error($e->getMessage());
});

// Parámetros enviados por fetch en formato JSON
$entrada = json_decode(file_get_contents('php://input'), true) ?? [];
$action  = $entrada['action'] ?? '';
$datos   = $entrada['data'] ?? [];
$filtros = $entrada['filters'] ?? [];
$pagina  = max(1, (int)($entrada['page'] ?? 1));
$limite  = min(50, max(1, (int)($entrada['limit'] ?? 10)));
