<?php
require_once __DIR__ . '/Env.php';

/**
 * Conexión a la base de datos con patrón Singleton.
 * Toda la aplicación comparte una única conexión PDO.
 */
class Conexion
{
    private static $instancia = null;
    private $pdo;

    private function __construct()
    {
        $dsn = 'mysql:host=' . Env::get('DB_HOST')
             . ';port=' . Env::get('DB_PORT', '3306')
             . ';dbname=' . Env::get('DB_NAME')
             . ';charset=utf8mb4';

        $this->pdo = new PDO($dsn, Env::get('DB_USER'), Env::get('DB_PASS'), [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
            PDO::MYSQL_ATTR_INIT_COMMAND => 'SET NAMES utf8mb4 COLLATE utf8mb4_spanish_ci',
        ]);
    }

    private function __clone() {}

    public function __wakeup()
    {
        throw new Exception('No se puede deserializar la conexión.');
    }

    /**
     * Devuelve la conexión PDO (la crea solo la primera vez)
     */
    public static function getInstance()
    {
        if (self::$instancia === null) {
            self::$instancia = new self();
        }
        return self::$instancia->pdo;
    }
}
