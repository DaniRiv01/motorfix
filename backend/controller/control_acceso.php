<?php
/**
 * Control de acceso por AUTH_KEY.
 * Lo incluyen todos los servicios web protegidos.
 */
require_once __DIR__ . '/respuesta.php';
require_once __DIR__ . '/../model/Usuario.php';

/**
 * Devuelve el usuario dueño del auth_key enviado en la petición.
 * Si el token no es válido o ha caducado, responde con error 401 y corta la ejecución (exit).
 */
function usuarioAutenticado(array $data): Usuario
{
    try {
        $usuario = Usuario::checkAuthKey($data['auth_key'] ?? null);
    } catch (Exception $e) {
        responder(false, mensajeError($e));
    }
    if ($usuario === null) {
        http_response_code(401);
        responder(false, 'No tienes permisos para acceder a esta sección. Inicia sesión de nuevo.');
    }
    return $usuario;
}

/**
 * Lanza una excepción si el rol del usuario no está en la lista indicada.
 */
function exigirRol(Usuario $usuario, array $roles): void
{
    if (!in_array($usuario->rol, $roles, true)) {
        throw new Exception('Tu rol no tiene permiso para realizar esta acción.');
    }
}
