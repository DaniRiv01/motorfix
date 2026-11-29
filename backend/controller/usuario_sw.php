<?php
/**
 * Servicio web de usuarios (panel de administración).
 * Acciones: get, insert, update, delete, metricas (admin) y mecanicos (admin y oficina).
 */
require_once __DIR__ . '/control_acceso.php';

// Parámetros de la petición fetch: { action, auth_key, data }
$data    = leerPeticion();
$action  = $data['action'] ?? '';
$arrData = $data['data'] ?? [];
// Usuario identificado por su auth_key (si no es válido, responde 401 y termina)
$usuarioActual = usuarioAutenticado($data);

try {
    switch ($action) {
        case 'get':
            exigirRol($usuarioActual, ['admin']);
            $filtros = $data['filters'] ?? [];
            responderListado('Listado de usuarios.', $data,
                fn($paginated, $page, $offset) => Usuario::getArray($filtros, $paginated, $page, $offset),
                fn() => Usuario::contar($filtros));
            break;

        case 'mecanicos':
            // Para el desplegable de asignación de citas
            exigirRol($usuarioActual, ['admin', 'oficina']);
            responder(true, 'Listado de mecánicos.', Usuario::getArray(['rol' => 'mecanico', 'activo' => 1]));
            break;

        case 'metricas':
            exigirRol($usuarioActual, ['admin']);
            responder(true, 'Métricas del taller.', Usuario::getMetricas());
            break;

        case 'insert':
            // Alta de empleados. Los clientes se registran desde el formulario público u oficina.
            exigirRol($usuarioActual, ['admin']);
            $rol = $arrData['rol'] ?? '';
            if (!in_array($rol, ['admin', 'oficina', 'mecanico'], true)) {
                throw new Exception('Desde aquí solo se pueden crear empleados (admin, oficina o mecánico).');
            }
            if (!filter_var($arrData['email'] ?? '', FILTER_VALIDATE_EMAIL)) {
                throw new Exception('El email no es válido.');
            }
            $usuario = new Usuario(null, trim($arrData['username'] ?? ''), trim($arrData['email']), $rol);
            $usuario->setPassword($arrData['password'] ?? '');
            $usuario->insert();
            responder(true, 'Usuario creado.', $usuario->toArray());
            break;

        case 'update':
            // Asignación de rol y activación/desactivación de cuentas
            exigirRol($usuarioActual, ['admin']);
            $usuario = Usuario::getById((int)($arrData['id_usuario'] ?? 0));
            if ($usuario === null) {
                throw new Exception('El usuario no existe.');
            }
            $rol = $arrData['rol'] ?? $usuario->rol;
            $activo = isset($arrData['activo']) ? (int)(bool)$arrData['activo'] : $usuario->activo;

            // Un cliente tiene ficha propia: no se convierte en empleado ni al revés
            if (($usuario->rol === 'cliente') !== ($rol === 'cliente')) {
                throw new Exception('No se puede cambiar entre rol cliente y rol de empleado.');
            }
            if ($usuario->id_usuario === $usuarioActual->id_usuario && ($rol !== 'admin' || $activo === 0)) {
                throw new Exception('No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.');
            }
            $usuario->rol = $rol;
            $usuario->activo = $activo;
            $usuario->update();
            if ($activo === 0) {
                $usuario->borrarAuthKey(); // expulsa al usuario desactivado
            }
            responder(true, 'Usuario actualizado.', $usuario->toArray());
            break;

        case 'delete':
            exigirRol($usuarioActual, ['admin']);
            $usuario = Usuario::getById((int)($arrData['id_usuario'] ?? 0));
            if ($usuario === null) {
                throw new Exception('El usuario no existe.');
            }
            if ($usuario->id_usuario === $usuarioActual->id_usuario) {
                throw new Exception('No puedes eliminar tu propia cuenta.');
            }
            $usuario->delete();
            responder(true, 'Usuario eliminado.');
            break;

        default:
            responder(false, 'Acción no soportada.');
    }
} catch (Throwable $e) {
    responder(false, mensajeError($e));
}
