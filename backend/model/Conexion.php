<?php
/**
 * Clase Conexion
 * Patrón Singleton: toda la aplicación comparte una única conexión PDO a MySQL.
 * Las credenciales se leen del archivo backend/.env (ver .env.example).
 */
class Conexion
{
    /** Instancia única de la clase */
    private static ?Conexion $instancia = null;

    /** Objeto PDO con la conexión abierta */
    private PDO $pdo;

    /**
     * Constructor privado: impide hacer "new Conexion()" desde fuera de la clase.
     */
    private function __construct()
    {
        $config = @parse_ini_file(__DIR__ . '/../.env');
        if ($config === false) {
            throw new Exception('No se encuentra el archivo de configuración .env');
        }

        $dsn = "mysql:host={$config['DB_HOST']};port={$config['DB_PORT']};dbname={$config['DB_NAME']};charset=utf8mb4";

        try {
            $this->pdo = new PDO($dsn, $config['DB_USER'], $config['DB_PASS'], [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION, // los errores lanzan excepciones
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,       // filas como array asociativo
                PDO::ATTR_EMULATE_PREPARES   => false,                  // sentencias preparadas reales
            ]);
        } catch (PDOException $e) {
            error_log('[MotorFix] ' . $e->getMessage());
            throw new Exception('No se ha podido conectar con la base de datos.');
        }
    }

    /**
     * Devuelve la conexión PDO. La crea solo la primera vez que se pide.
     */
    public static function getConexion(): PDO
    {
        if (self::$instancia === null) {
            self::$instancia = new self();
        }
        return self::$instancia->pdo;
    }

    /** Impide clonar la instancia única */
    private function __clone() {}
}
