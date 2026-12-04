<?php
require_once __DIR__ . '/Modelo.php';

/**
 * Usuario del sistema: credenciales, rol y token de acceso (auth_key)
 */
class Usuario extends Modelo
{
    const ROLES = ['admin', 'oficina', 'mecanico', 'cliente'];
    const HORAS_SESION = 8;

    protected static $tabla = 'usuario';

    protected $id;
    protected $nombre;
    protected $email;
    protected $password;
    protected $rol;
    protected $auth_key;
    protected $auth_inicio;
    protected $auth_fin;

    public function __construct($id = null, $nombre = null, $email = null, $rol = 'cliente')
    {
        $this->id = $id;
        $this->nombre = $nombre;
        $this->email = $email;
        $this->rol = $rol;
    }

    /**
     * Listado paginado de usuarios
     */
    public static function getArray($filtros = [], $pagina = 1, $limite = 10)
    {
        $sql = 'SELECT id, nombre, email, rol, creado FROM usuario WHERE 1 = 1';
        $params = [];
        if (!empty($filtros['texto'])) {
            $sql .= ' AND (nombre LIKE :t1 OR email LIKE :t2)';
            $params[':t1'] = $params[':t2'] = '%' . $filtros['texto'] . '%';
        }
        if (!empty($filtros['rol'])) {
            $sql .= ' AND rol = :rol';
            $params[':rol'] = $filtros['rol'];
        }
        return self::paginar($sql, $params, $pagina, $limite, 'nombre');
    }

    /**
     * Lista simple (id, nombre) de los usuarios de un rol
     */
    public static function getLista($rol)
    {
        $stmt = Conexion::getInstance()->prepare('SELECT id, nombre FROM usuario WHERE rol = :rol ORDER BY nombre');
        $stmt->execute([':rol' => $rol]);
        return $stmt->fetchAll();
    }

    public static function getByEmail($email)
    {
        $stmt = Conexion::getInstance()->prepare('SELECT * FROM usuario WHERE email = :email');
        $stmt->execute([':email' => $email]);
        $fila = $stmt->fetch();
        return $fila ? (new self())->rellenar($fila) : null;
    }

    /**
     * Cifra la contraseña con BCrypt
     */
    public function setPassword($plano)
    {
        if (strlen((string)$plano) < 8) {
            throw new Exception('La contraseña debe tener al menos 8 caracteres.');
        }
        $this->password = password_hash($plano, PASSWORD_BCRYPT);
    }

    private function validar()
    {
        if (empty($this->nombre)) throw new Exception('El nombre es obligatorio.');
        if (!filter_var($this->email, FILTER_VALIDATE_EMAIL)) throw new Exception('El email no es válido.');
        if (!in_array($this->rol, self::ROLES)) throw new Exception('El rol no es válido.');

        $otro = self::getByEmail($this->email);
        if ($otro && $otro->id != $this->id) throw new Exception('Ese email ya está registrado.');
    }

    public function insert()
    {
        $this->validar();
        if (empty($this->password)) throw new Exception('La contraseña es obligatoria.');

        $pdo = Conexion::getInstance();
        $stmt = $pdo->prepare('INSERT INTO usuario (nombre, email, password, rol) VALUES (:nombre, :email, :password, :rol)');
        $stmt->execute([
            ':nombre'   => $this->nombre,
            ':email'    => $this->email,
            ':password' => $this->password,
            ':rol'      => $this->rol,
        ]);
        $this->id = (int)$pdo->lastInsertId();
        return $this->id;
    }

    public function update()
    {
        if (empty($this->id)) throw new Exception('Falta el identificador.');
        $this->validar();

        $stmt = Conexion::getInstance()->prepare(
            'UPDATE usuario SET nombre = :nombre, email = :email, password = :password, rol = :rol WHERE id = :id'
        );
        $stmt->execute([
            ':nombre'   => $this->nombre,
            ':email'    => $this->email,
            ':password' => $this->password,
            ':rol'      => $this->rol,
            ':id'       => $this->id,
        ]);
        return $stmt->rowCount();
    }

    /**
     * Comprueba las credenciales y genera un nuevo auth_key
     */
    public static function login($email, $password)
    {
        $usuario = self::getByEmail($email);
        if (!$usuario || !password_verify((string)$password, $usuario->password)) {
            throw new Exception('Email o contraseña incorrectos.');
        }
        $usuario->generarAuthKey();
        return $usuario;
    }

    private function generarAuthKey()
    {
        $this->auth_key = hash('sha256', $this->email . date('c') . bin2hex(random_bytes(16)));
        $stmt = Conexion::getInstance()->prepare(
            'UPDATE usuario SET auth_key = :key, auth_inicio = NOW(),
             auth_fin = NOW() + INTERVAL ' . self::HORAS_SESION . ' HOUR WHERE id = :id'
        );
        $stmt->execute([':key' => $this->auth_key, ':id' => $this->id]);
    }

    public function logout()
    {
        $stmt = Conexion::getInstance()->prepare(
            'UPDATE usuario SET auth_key = NULL, auth_inicio = NULL, auth_fin = NULL WHERE id = :id'
        );
        $stmt->execute([':id' => $this->id]);
    }

    /**
     * Devuelve el usuario dueño de un auth_key vigente o null
     */
    public static function checkAuthKey($authKey)
    {
        if (!is_string($authKey) || strlen($authKey) !== 64) {
            return null;
        }
        $stmt = Conexion::getInstance()->prepare('SELECT * FROM usuario WHERE auth_key = :key AND auth_fin > NOW()');
        $stmt->execute([':key' => $authKey]);
        $fila = $stmt->fetch();
        return $fila ? (new self())->rellenar($fila) : null;
    }

    /**
     * Número de usuarios por rol
     */
    public static function contarPorRol()
    {
        return Conexion::getInstance()
            ->query('SELECT rol, COUNT(*) AS total FROM usuario GROUP BY rol')
            ->fetchAll(PDO::FETCH_KEY_PAIR);
    }

    /**
     * Datos públicos (sin contraseña ni token)
     */
    public function toArray()
    {
        return ['id' => $this->id, 'nombre' => $this->nombre, 'email' => $this->email, 'rol' => $this->rol];
    }
}
