<?php
/**
 * Servicio web de citas.
 * - Cliente:  get (sus citas), insert (solicitar cita), cancelar.
 * - Mecánico: get (su hoja de trabajo), trabajo (estado, horas y materiales).
 * - Oficina / admin: get, insert, update (validar, asignar mecánico, reprogramar), trabajo, delete.
 */
require_once __DIR__ . '/control_acceso.php';
require_once __DIR__ . '/../model/Cliente.php';
require_once __DIR__ . '/../model/Vehiculo.php';
require_once __DIR__ . '/../model/Cita.php';

// Parámetros de la petición fetch: { action, auth_key, data }
$data    = leerPeticion();
$action  = $data['action'] ?? '';
$arrData = $data['data'] ?? [];
// Usuario identificado por su auth_key (si no es válido, responde 401 y termina)
$usuarioActual = usuarioAutenticado($data);

try {
    $rol = $usuarioActual->rol;
    $idClientePropio = $rol === 'cliente' ? Cliente::getByUsuario($usuarioActual->id_usuario)->id_cliente : null;

    /** Busca la cita y comprueba que el usuario tiene acceso a ella */
    $buscarCita = function (int $id) use ($rol, $idClientePropio, $usuarioActual): Cita {
        $cita = Cita::getById($id);
        if ($cita === null) {
            throw new Exception('La cita no existe.');
        }
        if ($rol === 'cliente' && Vehiculo::getById($cita->id_vehiculo)->id_cliente !== $idClientePropio) {
            throw new Exception('La cita no existe.');
        }
        if ($rol === 'mecanico' && $cita->id_mecanico !== $usuarioActual->id_usuario) {
            throw new Exception('Esta cita no está asignada a ti.');
        }
        return $cita;
    };

    /** Igual que $buscarCita, pero además impide tocar citas ya facturadas */
    $buscarCitaEditable = function (int $id) use ($buscarCita): Cita {
        $cita = $buscarCita($id);
        if ($cita->estaFacturada()) {
            throw new Exception('La cita ya está facturada y no se puede modificar.');
        }
        return $cita;
    };

    switch ($action) {
        case 'get':
            $filtros = $data['filters'] ?? [];
            if ($rol === 'cliente')  $filtros['id_cliente'] = $idClientePropio;
            if ($rol === 'mecanico') $filtros['id_mecanico'] = $usuarioActual->id_usuario;
            responderListado('Listado de citas.', $data,
                fn($paginated, $page, $offset) => Cita::getArray($filtros, $paginated, $page, $offset),
                fn() => Cita::contar($filtros));
            break;

        case 'insert':
            exigirRol($usuarioActual, ['admin', 'oficina', 'cliente']);
            $vehiculo = Vehiculo::getById((int)($arrData['id_vehiculo'] ?? 0));
            if ($vehiculo === null || ($idClientePropio !== null && $vehiculo->id_cliente !== $idClientePropio)) {
                throw new Exception('Selecciona un vehículo válido.');
            }
            $fecha = $arrData['fecha_cita'] ?? '';
            if ($rol === 'cliente' && strtotime($fecha) < time()) {
                throw new Exception('La fecha de la cita debe ser posterior a hoy.');
            }
            $cita = new Cita(null, $vehiculo->id_vehiculo, $fecha, trim($arrData['motivo'] ?? ''));
            if ($rol !== 'cliente' && !empty($arrData['id_mecanico'])) {
                // Si la crea oficina con mecánico asignado ya queda confirmada
                $cita->id_mecanico = (int)$arrData['id_mecanico'];
                $cita->estado = 'confirmada';
            }
            $cita->insert();
            responder(true, 'Cita solicitada correctamente.', $cita->toArray());
            break;

        case 'update':
            // Validación y gestión de la cita por oficina
            exigirRol($usuarioActual, ['admin', 'oficina']);
            $cita = $buscarCitaEditable((int)($arrData['id_cita'] ?? 0));
            $cita->fecha_cita = $arrData['fecha_cita'] ?? $cita->fecha_cita;
            $cita->motivo = trim($arrData['motivo'] ?? $cita->motivo);
            $cita->estado = $arrData['estado'] ?? $cita->estado;
            $cita->id_mecanico = !empty($arrData['id_mecanico']) ? (int)$arrData['id_mecanico'] : null;
            if (in_array($cita->estado, ['confirmada', 'en_proceso'], true) && $cita->id_mecanico === null) {
                throw new Exception('Asigna un mecánico para confirmar la cita.');
            }
            $cita->update();
            responder(true, 'Cita actualizada.', $cita->toArray());
            break;

        case 'trabajo':
            // Parte de trabajo del mecánico: estado, horas imputadas y materiales
            exigirRol($usuarioActual, ['admin', 'oficina', 'mecanico']);
            $cita = $buscarCitaEditable((int)($arrData['id_cita'] ?? 0));
            if (in_array($cita->estado, ['pendiente', 'cancelada'], true)) {
                throw new Exception('La cita debe estar confirmada para registrar trabajo.');
            }
            $estado = $arrData['estado'] ?? $cita->estado;
            if (!in_array($estado, ['confirmada', 'en_proceso', 'finalizada'], true)) {
                throw new Exception('Estado no válido para el parte de trabajo.');
            }
            $cita->estado = $estado;
            $cita->horas_trabajo = (float)($arrData['horas_trabajo'] ?? 0);
            $cita->materiales_usados = trim($arrData['materiales_usados'] ?? '') ?: null;
            $cita->coste_materiales = (float)($arrData['coste_materiales'] ?? 0);
            $cita->update();
            responder(true, 'Parte de trabajo guardado.', $cita->toArray());
            break;

        case 'cancelar':
            exigirRol($usuarioActual, ['cliente']);
            $cita = $buscarCita((int)($arrData['id_cita'] ?? 0));
            if (!in_array($cita->estado, ['pendiente', 'confirmada'], true)) {
                throw new Exception('Solo se pueden cancelar citas pendientes o confirmadas.');
            }
            $cita->estado = 'cancelada';
            $cita->update();
            responder(true, 'Cita cancelada.');
            break;

        case 'delete':
            exigirRol($usuarioActual, ['admin', 'oficina']);
            $buscarCita((int)($arrData['id_cita'] ?? 0))->delete();
            responder(true, 'Cita eliminada.');
            break;

        default:
            responder(false, 'Acción no soportada.');
    }
} catch (Throwable $e) {
    responder(false, mensajeError($e));
}
