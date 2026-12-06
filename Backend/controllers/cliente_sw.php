<?php
/**
 * Servicio web de clientes
 */
require_once __DIR__ . '/init.php';
require_once __DIR__ . '/auth.inc.php';

switch ($action) {
    case 'get':
        exigirRol(['admin', 'oficina']);
        Respuesta::listado('Listado de clientes.', Cliente::getArray($filtros, $pagina, $limite));
        break;

    case 'lista':
        exigirRol(['admin', 'oficina']);
        Respuesta::ok('Lista de clientes.', Cliente::getLista());
        break;

    case 'perfil':
        $ficha = Cliente::getByUsuario($usuarioActual->id);
        if (!$ficha) {
            Respuesta::error('No hay ficha de cliente asociada.');
        }
        Respuesta::ok('Ficha de cliente.', $ficha->toArray());
        break;

    case 'insert':
        exigirRol(['admin', 'oficina']);
        $cliente = (new Cliente())->rellenar($datos);
        $cliente->insert();
        Respuesta::ok('Cliente registrado correctamente.', $cliente->toArray());
        break;

    case 'update':
        if ($usuarioActual->rol === 'cliente') {
            $propio = Cliente::getByUsuario($usuarioActual->id);
            if (!$propio || $propio->id != ($datos['id'] ?? 0)) {
                Respuesta::error('Solo puedes modificar tu propia ficha.');
            }
            $datos['usuario_id'] = $usuarioActual->id;
        } else {
            exigirRol(['admin', 'oficina']);
            $actual = Cliente::getById($datos['id'] ?? 0);
            if (!$actual) Respuesta::error('El cliente no existe.');
            $datos['usuario_id'] = $actual->usuario_id;
        }
        $cliente = (new Cliente())->rellenar($datos);
        $cliente->update();
        Respuesta::ok('Cliente actualizado correctamente.', $cliente->toArray());
        break;

    case 'delete':
        exigirRol(['admin', 'oficina']);
        $cliente = Cliente::getById($datos['id'] ?? 0);
        if (!$cliente) Respuesta::error('El cliente no existe.');
        $cliente->delete();
        Respuesta::ok('Cliente eliminado correctamente.');
        break;

    default:
        Respuesta::error('Acción no soportada.');
}
