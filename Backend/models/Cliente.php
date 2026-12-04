<?php
require_once __DIR__ . '/Modelo.php';

/**
 * Cliente del taller
 */
class Cliente extends Modelo
{
    protected static $tabla = 'cliente';

    protected $id;
    protected $usuario_id;
    protected $dni;
    protected $nombre;
    protected $apellidos;
    protected $telefono;
    protected $email;
    protected $direccion;

    public function __construct($id = null, $dni = null, $nombre = null, $apellidos = null, $telefono = null, $email = null, $direccion = null)
    {
        $this->id = $id;
        $this->dni = $dni;
        $this->nombre = $nombre;
        $this->apellidos = $apellidos;
        $this->telefono = $telefono;
        $this->email = $email;
        $this->direccion = $direccion;
    }

    /**
     * Listado paginado de clientes con su número de vehículos
     */
    public static function getArray($filtros = [], $pagina = 1, $limite = 10)
    {
        $sql = 'SELECT c.*, (SELECT COUNT(*) FROM vehiculo v WHERE v.cliente_id = c.id) AS vehiculos
                FROM cliente c WHERE 1 = 1';
        $params = [];
        if (!empty($filtros['texto'])) {
            $sql .= ' AND (c.dni LIKE :t1 OR c.nombre LIKE :t2 OR c.apellidos LIKE :t3 OR c.telefono LIKE :t4)';
            $texto = '%' . $filtros['texto'] . '%';
            $params = [':t1' => $texto, ':t2' => $texto, ':t3' => $texto, ':t4' => $texto];
        }
        return self::paginar($sql, $params, $pagina, $limite, 'c.apellidos, c.nombre');
    }

    /**
     * Lista simple para desplegables
     */
    public static function getLista()
    {
        return Conexion::getInstance()
            ->query("SELECT id, CONCAT(apellidos, ', ', nombre, ' (', dni, ')') AS nombre FROM cliente ORDER BY apellidos, nombre")
            ->fetchAll();
    }

    public static function getByUsuario($usuarioId)
    {
        return self::buscarPor('usuario_id', $usuarioId);
    }

    public static function getByDni($dni)
    {
        return self::buscarPor('dni', strtoupper((string)$dni));
    }

    private static function buscarPor($campo, $valor)
    {
        $stmt = Conexion::getInstance()->prepare("SELECT * FROM cliente WHERE $campo = :valor");
        $stmt->execute([':valor' => $valor]);
        $fila = $stmt->fetch();
        return $fila ? (new self())->rellenar($fila) : null;
    }

    /**
     * Comprueba formato y letra del DNI
     */
    public static function dniValido($dni)
    {
        if (!preg_match('/^[0-9]{8}[A-Z]$/', $dni)) return false;
        return $dni[8] === 'TRWAGMYFPDXBNJZSQVHLCKE'[(int)substr($dni, 0, 8) % 23];
    }

    private function validar()
    {
        $this->dni = strtoupper((string)$this->dni);
        if (!self::dniValido($this->dni)) throw new Exception('El DNI no es válido.');
        if (empty($this->nombre)) throw new Exception('El nombre es obligatorio.');
        if (empty($this->apellidos)) throw new Exception('Los apellidos son obligatorios.');
        if (!preg_match('/^[0-9+ ]{9,15}$/', (string)$this->telefono)) throw new Exception('El teléfono no es válido.');
        if (!empty($this->email) && !filter_var($this->email, FILTER_VALIDATE_EMAIL)) throw new Exception('El email no es válido.');

        $otro = self::getByDni($this->dni);
        if ($otro && $otro->id != $this->id) throw new Exception('Ya existe un cliente con ese DNI.');
    }

    private function valores()
    {
        return [
            ':usuario_id' => $this->usuario_id,
            ':dni'        => $this->dni,
            ':nombre'     => $this->nombre,
            ':apellidos'  => $this->apellidos,
            ':telefono'   => $this->telefono,
            ':email'      => $this->email,
            ':direccion'  => $this->direccion,
        ];
    }

    public function insert()
    {
        $this->validar();
        $pdo = Conexion::getInstance();
        $stmt = $pdo->prepare(
            'INSERT INTO cliente (usuario_id, dni, nombre, apellidos, telefono, email, direccion)
             VALUES (:usuario_id, :dni, :nombre, :apellidos, :telefono, :email, :direccion)'
        );
        $stmt->execute($this->valores());
        $this->id = (int)$pdo->lastInsertId();
        return $this->id;
    }

    public function update()
    {
        if (empty($this->id)) throw new Exception('Falta el identificador.');
        $this->validar();
        $stmt = Conexion::getInstance()->prepare(
            'UPDATE cliente SET usuario_id = :usuario_id, dni = :dni, nombre = :nombre, apellidos = :apellidos,
             telefono = :telefono, email = :email, direccion = :direccion WHERE id = :id'
        );
        $stmt->execute($this->valores() + [':id' => $this->id]);
        return $stmt->rowCount();
    }
}
