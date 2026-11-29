<?php
/**
 * Utilidades comunes de los servicios web:
 * - leerPeticion(): lee el JSON enviado por fetch() { action, auth_key, data }.
 * - responder(): devuelve SIEMPRE la estructura estándar { success, msg, data }.
 * - mensajeError(): convierte una excepción en un mensaje para el usuario.
 */
header('Content-Type: application/json; charset=utf-8');

function leerPeticion(): array
{
    return json_decode(file_get_contents('php://input'), true) ?? [];
}

/**
 * $extra permite completar la estructura estándar, p. ej. con los datos del paginador.
 */
function responder(bool $success, string $msg, $datos = [], array $extra = []): void
{
    echo json_encode(['success' => $success, 'msg' => $msg, 'data' => $datos] + $extra);
    exit();
}

/**
 * Parámetros de paginación de la petición: paginated, page y offset (registros por página).
 * "paginated" puede llegar como texto, por eso se compara con 'true'.
 */
function leerPaginacion(array $data): array
{
    $paginated = isset($data['paginated']) && ($data['paginated'] === true || $data['paginated'] === 'true');
    $page = max(1, (int)($data['page'] ?? 1));
    $offset = min(100, max(1, (int)($data['offset'] ?? 10)));
    return [$paginated, $page, $offset];
}

/**
 * Responde un listado. Si está paginado añade total, page y pages a la respuesta.
 *
 * @param callable $obtener fn(bool $paginated, int $page, int $offset): array  -> registros
 * @param callable $contar  fn(): int                                            -> total de registros
 */
function responderListado(string $msg, array $data, callable $obtener, callable $contar): void
{
    [$paginated, $page, $offset] = leerPaginacion($data);
    if (!$paginated) {
        responder(true, $msg, $obtener(false, 1, $offset));
    }
    $total = $contar();
    $pages = max(1, (int)ceil($total / $offset));
    $page = min($page, $pages);
    responder(true, $msg, $obtener(true, $page, $offset), [
        'total' => $total, 'page' => $page, 'pages' => $pages, 'offset' => $offset
    ]);
}

/**
 * Traduce una excepción a un mensaje apto para el usuario (sin detalles internos de SQL).
 */
function mensajeError(Throwable $e): string
{
    if ($e instanceof PDOException) {
        $codigo = $e->errorInfo[1] ?? 0;
        if ($codigo == 1062) return 'Ya existe un registro con esos datos (email, DNI, matrícula...).';
        if ($codigo == 1451) return 'No se puede eliminar: tiene datos asociados (citas o facturas).';
        error_log('[MotorFix] ' . $e->getMessage());
        return 'Error en la base de datos.';
    }
    return $e->getMessage();
}
