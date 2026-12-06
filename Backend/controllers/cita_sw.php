<?php
/**
 * Servicio web de citas e intervenciones de taller
 */
require_once __DIR__ . '/init.php';
require_once __DIR__ . '/auth.inc.php';

$fichaCliente = $usuarioActual->rol === 'cliente' ? Cliente::getByUsuario($usuarioActual->id) : null;

switch ($action) {
    case 'get':
        if ($usuarioActual->rol === 'cliente') {
            if (!$fichaCliente) Respuesta::error('No tienes ficha de cliente.');
            $filtros['cliente_id'] = $fichaCliente->id;
        } elseif ($usuarioActual->rol === 'mecanico') {
            $filtros['mecanico_id'] = $usuarioActual->id;
        }
        Respuesta::listado('Listado de citas.', Cita::getArray($filtros, $pagina, $limite));
        break;

    case 'pendientes_facturar':
        exigirRol(['admin', 'oficina']);
        Respuesta::ok('Citas pendientes de facturar.', Cita::getPendientesFacturar());
        break;

    case 'insert':
        if ($usuarioActual->rol === 'cliente') {
            if (!$fichaCliente) Respuesta::error('No tienes ficha de cliente.');
            $vehiculo = Vehiculo::getById($datos['vehiculo_id'] ?? 0);
            if (!$vehiculo || $vehiculo->cliente_id != $fichaCliente->id) {
                Respuesta::error('Selecciona uno de tus vehículos.');
            }
            $cita = new Cita(null, $vehiculo->id, $datos['fecha'] ?? '', $datos['motivo'] ?? '', 'pendiente');
            $cita->observaciones = $datos['observaciones'] ?? null;
        } else {
            exigirRol(['admin', 'oficina']);
            $cita = (new Cita())->rellenar($datos);
        }
        $cita->insert();
        Respuesta::ok('Cita registrada correctamente.', $cita->toArray());
        break;

    case 'update':
        $cita = Cita::getById($datos['id'] ?? 0);
        if (!$cita) Respuesta::error('La cita no existe.');

        if ($usuarioActual->rol === 'cliente') {
            $vehiculo = Vehiculo::getById($cita->vehiculo_id);
            if (!$fichaCliente || !$vehiculo || $vehiculo->cliente_id != $fichaCliente->id) {
                Respuesta::error('No puedes modificar esta cita.');
            }
            if ($cita->estado !== 'pendiente') {
                Respuesta::error('Solo puedes cancelar citas que aún estén pendientes.');
            }
            $cita->estado = 'cancelada';
        } elseif ($usuarioActual->rol === 'mecanico') {
            if ($cita->mecanico_id != $usuarioActual->id) {
                Respuesta::error('Esta intervención no está asignada a tu hoja de trabajo.');
            }
            $estadosTaller = ['confirmada', 'en_reparacion', 'finalizada'];
            if (!empty($datos['estado']) && in_array($datos['estado'], $estadosTaller, true)) {
                $cita->estado = $datos['estado'];
            }
            $cita->horas             = $datos['horas'] ?? $cita->horas;
            $cita->repuestos         = $datos['repuestos'] ?? $cita->repuestos;
            $cita->importe_repuestos = $datos['importe_repuestos'] ?? $cita->importe_repuestos;
            $cita->observaciones     = $datos['observaciones'] ?? $cita->observaciones;
        } else {
            exigirRol(['admin', 'oficina']);
            $cita->rellenar($datos);
        }
        $cita->update();
        Respuesta::ok('Cita actualizada correctamente.', $cita->toArray());
        break;

    case 'delete':
        exigirRol(['admin', 'oficina']);
        $cita = Cita::getById($datos['id'] ?? 0);
        if (!$cita) Respuesta::error('La cita no existe.');
        $cita->delete();
        Respuesta::ok('Cita eliminada correctamente.');
        break;

    default:
        Respuesta::error('Acción no soportada.');
}
