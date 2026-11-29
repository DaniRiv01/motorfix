<?php
/**
 * Servicio web de facturación.
 * - Cliente: get (sus facturas).
 * - Oficina / admin: get, pendientes (citas finalizadas sin factura), generar, pagar.
 */
require_once __DIR__ . '/control_acceso.php';
require_once __DIR__ . '/../model/Cliente.php';
require_once __DIR__ . '/../model/Factura.php';

// Parámetros de la petición fetch: { action, auth_key, data }
$data    = leerPeticion();
$action  = $data['action'] ?? '';
$arrData = $data['data'] ?? [];
// Usuario identificado por su auth_key (si no es válido, responde 401 y termina)
$usuarioActual = usuarioAutenticado($data);

try {
    exigirRol($usuarioActual, ['admin', 'oficina', 'cliente']);
    $esCliente = $usuarioActual->rol === 'cliente';

    switch ($action) {
        case 'get':
            $filtros = $data['filters'] ?? [];
            if ($esCliente) {
                // Un cliente solo ve sus facturas, aunque envíe otro id_cliente
                $filtros['id_cliente'] = Cliente::getByUsuario($usuarioActual->id_usuario)->id_cliente;
            }
            responderListado('Listado de facturas.', $data,
                fn($paginated, $page, $offset) => Factura::getArray($filtros, $paginated, $page, $offset),
                fn() => Factura::contar($filtros));
            break;

        case 'pendientes':
            // Citas finalizadas sin factura, con una vista previa del importe
            exigirRol($usuarioActual, ['admin', 'oficina']);
            $filtros = ['estado' => 'finalizada', 'sin_factura' => true];
            // Añade a cada cita el total que tendrá su factura
            $conPrevia = function (array $cita): array {
                $previa = new Factura(null, (int)$cita['id_cita'], null,
                                      round($cita['horas_trabajo'] * $cita['coste_hora'], 2), (float)$cita['coste_materiales']);
                $cita['importe_mano_obra'] = $previa->importe_mano_obra;
                $cita['total'] = $previa->total;
                return $cita;
            };
            responderListado('Citas pendientes de facturar.', $data,
                fn($paginated, $page, $offset) => array_map($conPrevia, Cita::getArray($filtros, $paginated, $page, $offset)),
                fn() => Cita::contar($filtros));
            break;

        case 'generar':
            exigirRol($usuarioActual, ['admin', 'oficina']);
            $factura = Factura::generarDesdeCita((int)($arrData['id_cita'] ?? 0));
            responder(true, 'Factura ' . $factura->numero_factura . ' generada.', $factura->toArray());
            break;

        case 'pagar':
            exigirRol($usuarioActual, ['admin', 'oficina']);
            $factura = Factura::getById((int)($arrData['id_factura'] ?? 0));
            if ($factura === null) {
                throw new Exception('La factura no existe.');
            }
            $factura->pagada = !empty($arrData['pagada']) ? 1 : 0;
            $factura->update();
            responder(true, $factura->pagada ? 'Factura marcada como pagada.' : 'Factura marcada como pendiente.');
            break;

        default:
            responder(false, 'Acción no soportada.');
    }
} catch (Throwable $e) {
    responder(false, mensajeError($e));
}
