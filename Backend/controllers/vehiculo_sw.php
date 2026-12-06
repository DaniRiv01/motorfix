<?php
/**
 * Servicio web de vehículos
 */
require_once __DIR__ . '/init.php';
require_once __DIR__ . '/auth.inc.php';

$fichaCliente = $usuarioActual->rol === 'cliente' ? Cliente::getByUsuario($usuarioActual->id) : null;

switch ($action) {
    case 'get':
        if ($usuarioActual->rol === 'cliente') {
            if (!$fichaCliente) Respuesta::error('No tienes ficha de cliente.');
            $filtros['cliente_id'] = $fichaCliente->id;
        } else {
            exigirRol(['admin', 'oficina']);
        }
        Respuesta::listado('Listado de vehículos.', Vehiculo::getArray($filtros, $pagina, $limite));
        break;

    case 'lista':
        if ($usuarioActual->rol === 'cliente') {
            if (!$fichaCliente) Respuesta::error('No tienes ficha de cliente.');
            Respuesta::ok('Mis vehículos.', Vehiculo::getLista($fichaCliente->id));
        }
        exigirRol(['admin', 'oficina']);
        $cid = !empty($filtros['cliente_id']) ? (int)$filtros['cliente_id'] : null;
        Respuesta::ok('Lista de vehículos.', Vehiculo::getLista($cid));
        break;

    case 'insert':
        if ($usuarioActual->rol === 'cliente') {
            if (!$fichaCliente) Respuesta::error('No tienes ficha de cliente.');
            $datos['cliente_id'] = $fichaCliente->id;
        } else {
            exigirRol(['admin', 'oficina']);
        }
        $vehiculo = (new Vehiculo())->rellenar($datos);
        $vehiculo->insert();
        Respuesta::ok('Vehículo guardado correctamente.', $vehiculo->toArray());
        break;

    case 'update':
        $actual = Vehiculo::getById($datos['id'] ?? 0);
        if (!$actual) Respuesta::error('El vehículo no existe.');

        if ($usuarioActual->rol === 'cliente') {
            if (!$fichaCliente || $actual->cliente_id != $fichaCliente->id) {
                Respuesta::error('No puedes modificar este vehículo.');
            }
            $datos['cliente_id'] = $fichaCliente->id;
        } else {
            exigirRol(['admin', 'oficina']);
        }
        $vehiculo = (new Vehiculo())->rellenar($datos);
        $vehiculo->update();
        Respuesta::ok('Vehículo actualizado correctamente.', $vehiculo->toArray());
        break;

    case 'delete':
        $actual = Vehiculo::getById($datos['id'] ?? 0);
        if (!$actual) Respuesta::error('El vehículo no existe.');

        if ($usuarioActual->rol === 'cliente') {
            if (!$fichaCliente || $actual->cliente_id != $fichaCliente->id) {
                Respuesta::error('No puedes eliminar este vehículo.');
            }
        } else {
            exigirRol(['admin', 'oficina']);
        }
        $actual->delete();
        Respuesta::ok('Vehículo eliminado correctamente.');
        break;

    default:
        Respuesta::error('Acción no soportada.');
}
