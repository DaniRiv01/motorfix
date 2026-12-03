<?php
/**
 * Lee las variables de configuración del archivo .env
 * situado en la raíz del Backend.
 */
class Env
{
    private static $vars = null;

    /**
     * Devuelve el valor de una variable del .env
     */
    public static function get($clave, $defecto = null)
    {
        if (self::$vars === null) {
            self::cargar(__DIR__ . '/../.env');
        }
        return self::$vars[$clave] ?? $defecto;
    }

    private static function cargar($ruta)
    {
        if (!is_file($ruta)) {
            throw new Exception('No se encuentra el archivo .env');
        }
        self::$vars = [];
        foreach (file($ruta, FILE_IGNORE_NEW_LINES) as $linea) {
            $linea = trim($linea);
            if ($linea === '' || $linea[0] === '#' || strpos($linea, '=') === false) {
                continue;
            }
            [$clave, $valor] = array_map('trim', explode('=', $linea, 2));
            self::$vars[$clave] = trim($valor, "\"'");
        }
    }
}
