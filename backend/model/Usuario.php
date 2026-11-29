<?php
require_once __DIR__ . '/Conexion.php';

/**
 * Clase Usuario
 * Modelo de la tabla `usuario`: credenciales, rol y token de sesión (auth_key).
 */
class Usuario
{
    public const ROLES = ['admin', 'oficina', 'mecanico', 'cliente'];
    /** Horas de validez del auth_key */
    private const HORAS_TOKEN = 8;

    private ?int $id_usuario;
    private ?string $username;
    private ?string $email;
    private ?string $password_hash = null;
    private string $rol;
    private ?string $auth_key = null;
    private ?string $auth_key_expira = null;
    private int $activo;

    private static string $tableName = 'usuario';

    public function __construct(?int $id_usuario = null, ?string $username = null, ?string $email = null,
                                string $rol = 'cliente', int $activo = 1)
    {
        $this->id_usuario = $id_usuario;
        $this->username = $username;
        $this->email = $email;
        $this->rol = $rol;
        $this->activo = $activo;
    }

    public function __get(string $propiedad)
    {
        if (property_exists($this, $propiedad)) {
            return $this->$propiedad;
        }
        return null;
    }

    public function __set(string $propiedad, $valor): void
    {
        if (property_exists($this, $propiedad)) {
            $this->$propiedad = $valor;
        }
    }

    /**
     * Cifra la contraseña con BCrypt y la guarda en el objeto.
     */
    public function setPassword(string $password): void
    {
        if (strlen($password) < 8) {
            throw new Exception('La contraseña debe tener al menos 8 caracteres.');
        }
        $this->password_hash = password_hash($password, PASSWORD_BCRYPT);
    }

    /**
     * Datos públicos del usuario (sin hash de contraseña ni token).
     */
    public function toArray(): array
    {
        return [
            'id_usuario' => $this->id_usuario,
            'username'   => $this->username,
            'email'      => $this->email,
            'rol'        => $this->rol,
            'activo'     => $this->activo,
        ];
    }

    /** Crea un objeto Usuario a partir de una fila de la BD */
    private static function desdeFila(array $f): Usuario
    {
        $u = new Usuario((int)$f['id_usuario'], $f['username'], $f['email'], $f['rol'], (int)$f['activo']);
        $u->password_hash = $f['password_hash'];
        $u->auth_key = $f['auth_key'];
        $u->auth_key_expira = $f['auth_key_expira'];
        return $u;
    }

    // ---------------------------------------------------------------- Lectura

    /**
     * Condiciones WHERE de los listados. Filtros: rol, activo, texto (usuario o email).
     */
    private static function where(array $filtros, array &$params): string
    {
        $sql = ' WHERE 1=1';
        if (!empty($filtros['rol'])) {
            $sql .= ' AND rol = :rol';
            $params[':rol'] = $filtros['rol'];
        }
        if (isset($filtros['activo']) && $filtros['activo'] !== '') {
            $sql .= ' AND activo = :activo';
            $params[':activo'] = (int)$filtros['activo'];
        }
        if (!empty($filtros['texto'])) {
            $sql .= ' AND (username LIKE :texto OR email LIKE :texto2)';
            $params[':texto'] = $params[':texto2'] = '%' . $filtros['texto'] . '%';
        }
        return $sql;
    }

    /**
     * Lista de usuarios (sin datos sensibles), opcionalmente paginada.
     */
    public static function getArray(array $filtros = [], bool $paginated = false, int $page = 1, int $offset = 10): array
    {
        $params = [];
        $sql = 'SELECT id_usuario, username, email, rol, activo, created_at FROM ' . self::$tableName
             . self::where($filtros, $params) . ' ORDER BY rol, username';
        if ($paginated) {
            // Valores enteros forzados con (int): no admiten inyección
            $sql .= ' LIMIT ' . (($page - 1) * $offset) . ', ' . $offset;
        }
        $stmt = Conexion::getConexion()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /** Número total de usuarios que cumplen los filtros (para el paginador) */
    public static function contar(array $filtros = []): int
    {
        $params = [];
        $stmt = Conexion::getConexion()->prepare('SELECT COUNT(*) FROM ' . self::$tableName . self::where($filtros, $params));
        $stmt->execute($params);
        return (int)$stmt->fetchColumn();
    }

    public static function getById(int $id): ?Usuario
    {
        $stmt = Conexion::getConexion()->prepare('SELECT * FROM ' . self::$tableName . ' WHERE id_usuario = :id');
        $stmt->execute([':id' => $id]);
        $fila = $stmt->fetch();
        return $fila ? self::desdeFila($fila) : null;
    }

    public static function getByEmail(string $email): ?Usuario
    {
        $stmt = Conexion::getConexion()->prepare('SELECT * FROM ' . self::$tableName . ' WHERE email = :email');
        $stmt->execute([':email' => $email]);
        $fila = $stmt->fetch();
        return $fila ? self::desdeFila($fila) : null;
    }

    // ------------------------------------------------------------------- CRUD

    public function insert(): int
    {
        if (empty($this->username) || empty($this->email) || empty($this->password_hash)) {
            throw new Exception('Usuario, email y contraseña son obligatorios.');
        }
        if (!in_array($this->rol, self::ROLES, true)) {
            throw new Exception('Rol no válido.');
        }
        $pdo = Conexion::getConexion();
        $stmt = $pdo->prepare('INSERT INTO ' . self::$tableName . ' (username, email, password_hash, rol, activo)
                               VALUES (:username, :email, :password_hash, :rol, :activo)');
        $stmt->execute([
            ':username'      => $this->username,
            ':email'         => $this->email,
            ':password_hash' => $this->password_hash,
            ':rol'           => $this->rol,
            ':activo'        => $this->activo,
        ]);
        $this->id_usuario = (int)$pdo->lastInsertId();
        return $this->id_usuario;
    }

    public function update(): bool
    {
        if (empty($this->id_usuario)) {
            throw new Exception('Falta el identificador del usuario.');
        }
        if (!in_array($this->rol, self::ROLES, true)) {
            throw new Exception('Rol no válido.');
        }
        $stmt = Conexion::getConexion()->prepare('UPDATE ' . self::$tableName . '
            SET username = :username, email = :email, password_hash = :password_hash, rol = :rol, activo = :activo
            WHERE id_usuario = :id');
        return $stmt->execute([
            ':username'      => $this->username,
            ':email'         => $this->email,
            ':password_hash' => $this->password_hash,
            ':rol'           => $this->rol,
            ':activo'        => $this->activo,
            ':id'            => $this->id_usuario,
        ]);
    }

    /**
     * Elimina el usuario. Por las claves foráneas en cascada se borra también su ficha de cliente.
     */
    public function delete(): bool
    {
        if (empty($this->id_usuario)) {
            throw new Exception('Falta el identificador del usuario.');
        }
        $stmt = Conexion::getConexion()->prepare('DELETE FROM ' . self::$tableName . ' WHERE id_usuario = :id');
        return $stmt->execute([':id' => $this->id_usuario]);
    }

    // --------------------------------------------------------- Autenticación

    /**
     * Comprueba email y contraseña (password_verify). Si son correctos genera un auth_key nuevo.
     */
    public static function login(string $email, string $password): ?Usuario
    {
        $usuario = self::getByEmail($email);
        if ($usuario === null || !password_verify($password, $usuario->password_hash)) {
            return null;
        }
        if ($usuario->activo !== 1) {
            throw new Exception('La cuenta está desactivada. Contacta con el taller.');
        }
        $usuario->generarAuthKey();
        return $usuario;
    }

    /**
     * Genera un token único: hash SHA-256 de usuario + fecha + frase aleatoria.
     * Se guarda en BD junto con su fecha de caducidad.
     */
    public function generarAuthKey(): string
    {
        $cadena = $this->email . date('Y-m-d H:i:s') . bin2hex(random_bytes(16));
        $this->auth_key = hash('sha256', $cadena);

        // La caducidad se calcula en MySQL para usar el mismo reloj que en checkAuthKey()
        $stmt = Conexion::getConexion()->prepare('UPDATE ' . self::$tableName . '
            SET auth_key = :auth_key, auth_key_expira = DATE_ADD(NOW(), INTERVAL ' . self::HORAS_TOKEN . ' HOUR)
            WHERE id_usuario = :id');
        $stmt->execute([':auth_key' => $this->auth_key, ':id' => $this->id_usuario]);
        return $this->auth_key;
    }

    /** Invalida el token actual (logout) */
    public function borrarAuthKey(): void
    {
        $stmt = Conexion::getConexion()->prepare('UPDATE ' . self::$tableName . '
            SET auth_key = NULL, auth_key_expira = NULL WHERE id_usuario = :id');
        $stmt->execute([':id' => $this->id_usuario]);
    }

    /**
     * Devuelve el usuario dueño del auth_key si el token existe, no ha caducado y la cuenta está activa.
     */
    public static function checkAuthKey(?string $authKey): ?Usuario
    {
        if (!is_string($authKey) || !preg_match('/^[a-f0-9]{64}$/', $authKey)) {
            return null;
        }
        $stmt = Conexion::getConexion()->prepare('SELECT * FROM ' . self::$tableName . '
            WHERE auth_key = :auth_key AND auth_key_expira > NOW() AND activo = 1');
        $stmt->execute([':auth_key' => $authKey]);
        $fila = $stmt->fetch();
        return $fila ? self::desdeFila($fila) : null;
    }

    /**
     * Pequeño resumen para el panel de administración.
     */
    public static function getMetricas(): array
    {
        $pdo = Conexion::getConexion();
        return [
            'usuarios'        => (int)$pdo->query('SELECT COUNT(*) FROM usuario WHERE activo = 1')->fetchColumn(),
            'clientes'        => (int)$pdo->query('SELECT COUNT(*) FROM cliente')->fetchColumn(),
            'vehiculos'       => (int)$pdo->query('SELECT COUNT(*) FROM vehiculo')->fetchColumn(),
            'citas_activas'   => (int)$pdo->query("SELECT COUNT(*) FROM cita WHERE estado IN ('pendiente','confirmada','en_proceso')")->fetchColumn(),
            'citas_pendientes'=> (int)$pdo->query("SELECT COUNT(*) FROM cita WHERE estado = 'pendiente'")->fetchColumn(),
            'facturado'       => (float)$pdo->query('SELECT COALESCE(SUM(total), 0) FROM factura')->fetchColumn(),
            'pendiente_cobro' => (float)$pdo->query('SELECT COALESCE(SUM(total), 0) FROM factura WHERE pagada = 0')->fetchColumn(),
        ];
    }
}
