<?php
/**
 * Servicio web de facturación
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
        Respuesta::listado('Listado de facturas.', Factura::getArray($filtros, $pagina, $limite));
        break;

    case 'insert':
        exigirRol(['admin', 'oficina']);
        $precioHora = isset($datos['precio_hora']) && $datos['precio_hora'] !== ''
            ? (float)$datos['precio_hora']
            : Factura::PRECIO_HORA_DEFECTO;

        $factura = new Factura(null, $datos['cita_id'] ?? null, $precioHora);
        $factura->pagada = !empty($datos['pagada']) ? 1 : 0;
        $factura->insert();
        Respuesta::ok('Factura emitida correctamente.', $factura->toArray());
        break;

    case 'update':
        exigirRol(['admin', 'oficina']);
        $factura = Factura::getById($datos['id'] ?? 0);
        if (!$factura) Respuesta::error('La factura no existe.');
        $factura->pagada = !empty($datos['pagada']) ? 1 : 0;
        $factura->update();
        Respuesta::ok('Estado de pago actualizado.', $factura->toArray());
        break;

    case 'delete':
        exigirRol(['admin', 'oficina']);
        $factura = Factura::getById($datos['id'] ?? 0);
        if (!$factura) Respuesta::error('La factura no existe.');
        $factura->delete();
        Respuesta::ok('Factura eliminada correctamente.');
        break;

    default:
        Respuesta::error('Acción no soportada.');
}
