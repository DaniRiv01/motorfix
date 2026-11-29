<?php
/**
 * Servicio web de clientes (oficina y administración).
 * Acciones: get, insert, update, delete.
 */
require_once __DIR__ . '/control_acceso.php';
require_once __DIR__ . '/../model/Cliente.php';

// Parámetros de la petición fetch: { action, auth_key, data }
$data    = leerPeticion();
$action  = $data['action'] ?? '';
$arrData = $data['data'] ?? [];
// Usuario identificado por su auth_key (si no es válido, responde 401 y termina)
$usuarioActual = usuarioAutenticado($data);

try {
    exigirRol($usuarioActual, ['admin', 'oficina']);

    switch ($action) {
        case 'get':
            $filtros = $data['filters'] ?? [];
            responderListado('Listado de clientes.', $data,
                fn($paginated, $page, $offset) => Cliente::getArray($filtros, $paginated, $page, $offset),
                fn() => Cliente::contar($filtros));
            break;

        case 'insert':
            // Crea la cuenta de usuario y la ficha de cliente en una transacción
            if (!filter_var($arrData['email'] ?? '', FILTER_VALIDATE_EMAIL)) {
                throw new Exception('El email no es válido.');
            }
            $pdo = Conexion::getConexion();
            $pdo->beginTransaction();
            try {
                $usuario = new Usuario(null, trim($arrData['username'] ?? ''), trim($arrData['email']), 'cliente');
                $usuario->setPassword($arrData['password'] ?? '');
                $usuario->insert();

                $cliente = new Cliente(null, $usuario->id_usuario, $arrData['dni'] ?? null, trim($arrData['nombre'] ?? ''),
                                       trim($arrData['apellidos'] ?? ''), trim($arrData['telefono'] ?? ''),
                                       trim($arrData['direccion'] ?? '') ?: null);
                $cliente->insert();
                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }
            responder(true, 'Cliente dado de alta.', $cliente->toArray());
            break;

        case 'update':
            $cliente = Cliente::getById((int)($arrData['id_cliente'] ?? 0));
            if ($cliente === null) {
                throw new Exception('El cliente no existe.');
            }
            $cliente->dni = strtoupper(trim($arrData['dni'] ?? ''));
            $cliente->nombre = trim($arrData['nombre'] ?? '');
            $cliente->apellidos = trim($arrData['apellidos'] ?? '');
            $cliente->telefono = trim($arrData['telefono'] ?? '');
            $cliente->direccion = trim($arrData['direccion'] ?? '') ?: null;
            $cliente->update();
            responder(true, 'Cliente actualizado.', $cliente->toArray());
            break;

        case 'delete':
            $cliente = Cliente::getById((int)($arrData['id_cliente'] ?? 0));
            if ($cliente === null) {
                throw new Exception('El cliente no existe.');
            }
            // Al borrar el usuario se borran en cascada la ficha, sus vehículos y sus citas.
            // Si tiene facturas emitidas, MySQL lo impide (ON DELETE RESTRICT).
            Usuario::getById($cliente->id_usuario)->delete();
            responder(true, 'Cliente eliminado.');
            break;

        default:
            responder(false, 'Acción no soportada.');
    }
} catch (Throwable $e) {
    responder(false, mensajeError($e));
}
