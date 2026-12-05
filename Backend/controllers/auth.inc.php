<?php
/**
 * Verifica que la petición incluya un auth_key válido
 * y opcionalmente que el usuario tenga uno de los roles permitidos.
 */
$authKey = $entrada['auth_key'] ?? '';
$usuarioActual = Usuario::checkAuthKey($authKey);

if (!$usuarioActual) {
    Respuesta::enviar(false, 'Sesión no válida o caducada. Inicia sesión de nuevo.', [], ['no_auth' => true]);
}

function exigirRol(array $rolesPermitidos)
{
    global $usuarioActual;
    if (!in_array($usuarioActual->rol, $rolesPermitidos, true)) {
        Respuesta::error('No tienes permisos para realizar esta acción.');
    }
}
