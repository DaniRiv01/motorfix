<?php
require_once __DIR__ . '/Modelo.php';

/**
 * Vehículo de un cliente (relación 1:N)
 */
class Vehiculo extends Modelo
{
    protected static $tabla = 'vehiculo';

    protected $id;
    protected $cliente_id;
    protected $matricula;
    protected $marca;
    protected $modelo;
    protected $anio;
    protected $color;

    public function __construct($id = null, $cliente_id = null, $matricula = null, $marca = null, $modelo = null, $anio = null, $color = null)
    {
        $this->id = $id;
        $this->cliente_id = $cliente_id;
        $this->matricula = $matricula;
        $this->marca = $marca;
        $this->modelo = $modelo;
        $this->anio = $anio;
        $this->color = $color;
    }

    /**
     * Listado paginado de vehículos con el nombre del cliente
     */
    public static function getArray($filtros = [], $pagina = 1, $limite = 10)
    {
        $sql = "SELECT v.*, CONCAT(c.nombre, ' ', c.apellidos) AS cliente
                FROM vehiculo v JOIN cliente c ON c.id = v.cliente_id WHERE 1 = 1";
        $params = [];
        if (!empty($filtros['cliente_id'])) {
            $sql .= ' AND v.cliente_id = :cliente';
            $params[':cliente'] = (int)$filtros['cliente_id'];
        }
        if (!empty($filtros['texto'])) {
            $sql .= ' AND (v.matricula LIKE :t1 OR v.marca LIKE :t2 OR v.modelo LIKE :t3)';
            $texto = '%' . $filtros['texto'] . '%';
            $params += [':t1' => $texto, ':t2' => $texto, ':t3' => $texto];
        }
        return self::paginar($sql, $params, $pagina, $limite, 'v.matricula');
    }

    /**
     * Lista simple para desplegables (opcionalmente de un cliente)
     */
    public static function getLista($clienteId = null)
    {
        $sql = "SELECT id, CONCAT(matricula, ' - ', marca, ' ', modelo) AS nombre FROM vehiculo";
        $params = [];
        if ($clienteId) {
            $sql .= ' WHERE cliente_id = :cliente';
            $params[':cliente'] = (int)$clienteId;
        }
        $stmt = Conexion::getInstance()->prepare($sql . ' ORDER BY matricula');
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    private function validar()
    {
        $this->matricula = strtoupper(str_replace([' ', '-'], '', (string)$this->matricula));
        if (empty($this->cliente_id)) throw new Exception('El cliente es obligatorio.');
        if (!preg_match('/^[A-Z0-9]{4,10}$/', $this->matricula)) throw new Exception('La matrícula no es válida.');
        if (empty($this->marca)) throw new Exception('La marca es obligatoria.');
        if (empty($this->modelo)) throw new Exception('El modelo es obligatorio.');
        if (!empty($this->anio) && ($this->anio < 1900 || $this->anio > date('Y') + 1)) throw new Exception('El año no es válido.');

        $stmt = Conexion::getInstance()->prepare('SELECT id FROM vehiculo WHERE matricula = :m AND id <> :id');
        $stmt->execute([':m' => $this->matricula, ':id' => (int)$this->id]);
        if ($stmt->fetch()) throw new Exception('Ya existe un vehículo con esa matrícula.');
    }

    private function valores()
    {
        return [
            ':cliente_id' => $this->cliente_id,
            ':matricula'  => $this->matricula,
            ':marca'      => $this->marca,
            ':modelo'     => $this->modelo,
            ':anio'       => $this->anio ?: null,
            ':color'      => $this->color,
        ];
    }

    public function insert()
    {
        $this->validar();
        $pdo = Conexion::getInstance();
        $stmt = $pdo->prepare(
            'INSERT INTO vehiculo (cliente_id, matricula, marca, modelo, anio, color)
             VALUES (:cliente_id, :matricula, :marca, :modelo, :anio, :color)'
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
            'UPDATE vehiculo SET cliente_id = :cliente_id, matricula = :matricula, marca = :marca,
             modelo = :modelo, anio = :anio, color = :color WHERE id = :id'
        );
        $stmt->execute($this->valores() + [':id' => $this->id]);
        return $stmt->rowCount();
    }
}
