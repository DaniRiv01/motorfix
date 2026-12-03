<?php
/**
 * Vista del Backend: genera la respuesta JSON estándar
 * { "success": bool, "msg": string, "data": [] }
 */
class Respuesta
{
    public static function enviar($success, $msg, $data = [], $extra = [])
    {
        echo json_encode(
            array_merge(['success' => $success, 'msg' => $msg, 'data' => $data], $extra),
            JSON_UNESCAPED_UNICODE
        );
        exit();
    }

    public static function ok($msg, $data = [], $extra = [])
    {
        self::enviar(true, $msg, $data, $extra);
    }

    public static function error($msg)
    {
        self::enviar(false, $msg);
    }

    /**
     * Respuesta para listados paginados
     */
    public static function listado($msg, $resultado)
    {
        self::enviar(true, $msg, $resultado['items'], ['paginacion' => $resultado['paginacion']]);
    }
}
