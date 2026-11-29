<?php
/**
 * Servicio web de vehículos.
 * - Cliente: solo ve y gestiona sus propios vehículos.
 * - Oficina / admin: gestionan los vehículos de cualquier cliente.
 * Acciones: get, insert, update, delete.
 */
require_once __DIR__ . '/control_acceso.php';
require_once __DIR__ . '/../model/Cliente.php';
require_once __DIR__ . '/../model/Vehiculo.php';

// Parámetros de la petición fetch: { action, auth_key, data }
$data    = leerPeticion();
$action  = $data['action'] ?? '';
$arrData = $data['data'] ?? [];
// Usuario identificado por su auth_key (si no es válido, responde 401 y termina)
$usuarioActual = usuarioAutenticado($data);

try {
    exigirRol($usuarioActual, ['admin', 'oficina', 'cliente']);

    // Si es cliente, todas las operaciones quedan limitadas a su ficha
    $idClientePropio = null;
    if ($usuarioActual->rol === 'cliente') {
        $idClientePropio = Cliente::getByUsuario($usuarioActual->id_usuario)->id_cliente;
    }

    /** Devuelve el vehículo comprobando que el cliente es su dueño */
    $buscarVehiculo = function (int $id) use ($idClientePropio): Vehiculo {
        $vehiculo = Vehiculo::getById($id);
        if ($vehiculo === null || ($idClientePropio !== null && $vehiculo->id_cliente !== $idClientePropio)) {
            throw new Exception('El vehículo no existe.');
        }
        return $vehiculo;
    };

    switch ($action) {
        case 'get':
            $filtros = $data['filters'] ?? [];
            if ($idClientePropio) $filtros['id_cliente'] = $idClientePropio; // un cliente solo ve los suyos
            responderListado('Listado de vehículos.', $data,
                fn($paginated, $page, $offset) => Vehiculo::getArray($filtros, $paginated, $page, $offset),
                fn() => Vehiculo::contar($filtros));
            break;

        case 'insert':
            $vehiculo = new Vehiculo(null, $idClientePropio ?? (int)($arrData['id_cliente'] ?? 0),
                                     $arrData['matricula'] ?? null, trim($arrData['marca'] ?? ''),
                                     trim($arrData['modelo'] ?? ''), (int)($arrData['anio'] ?? 0),
                                     (int)($arrData['kilometraje'] ?? 0), $arrData['combustible'] ?? 'Gasolina',
                                     $arrData['color'] ?? '#FFFFFF');
            $vehiculo->insert();
            responder(true, 'Vehículo registrado.', $vehiculo->toArray());
            break;

        case 'update':
            $vehiculo = $buscarVehiculo((int)($arrData['id_vehiculo'] ?? 0));
            if ($idClientePropio === null && !empty($arrData['id_cliente'])) {
                $vehiculo->id_cliente = (int)$arrData['id_cliente']; // oficina puede cambiar el propietario
            }
            $vehiculo->matricula = strtoupper(preg_replace('/[\s-]/', '', $arrData['matricula'] ?? ''));
            $vehiculo->marca = trim($arrData['marca'] ?? '');
            $vehiculo->modelo = trim($arrData['modelo'] ?? '');
            $vehiculo->anio = (int)($arrData['anio'] ?? 0);
            $vehiculo->kilometraje = (int)($arrData['kilometraje'] ?? 0);
            $vehiculo->combustible = $arrData['combustible'] ?? 'Gasolina';
            $vehiculo->color = $arrData['color'] ?? '#FFFFFF';
            $vehiculo->update();
            responder(true, 'Vehículo actualizado.', $vehiculo->toArray());
            break;

        case 'delete':
            $vehiculo = $buscarVehiculo((int)($arrData['id_vehiculo'] ?? 0));
            $vehiculo->delete();
            responder(true, 'Vehículo eliminado.');
            break;

        default:
            responder(false, 'Acción no soportada.');
    }
} catch (Throwable $e) {
    responder(false, mensajeError($e));
}
