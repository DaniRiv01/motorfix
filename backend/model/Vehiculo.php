<?php
require_once __DIR__ . '/Conexion.php';

/**
 * Clase Vehiculo
 * Modelo de la tabla `vehiculo`. Un cliente puede tener varios vehículos (1:N).
 */
class Vehiculo
{
    public const COMBUSTIBLES = ['Gasolina', 'Diésel', 'Híbrido', 'Eléctrico', 'GLP'];

    private ?int $id_vehiculo;
    private ?int $id_cliente;
    private ?string $matricula;
    private ?string $marca;
    private ?string $modelo;
    private ?int $anio;
    private int $kilometraje;
    private string $combustible;
    private string $color;

    private static string $tableName = 'vehiculo';

    public function __construct(?int $id_vehiculo = null, ?int $id_cliente = null, ?string $matricula = null,
                                ?string $marca = null, ?string $modelo = null, ?int $anio = null,
                                int $kilometraje = 0, string $combustible = 'Gasolina', string $color = '#FFFFFF')
    {
        $this->id_vehiculo = $id_vehiculo;
        $this->id_cliente = $id_cliente;
        // La matrícula se guarda normalizada: mayúsculas y sin espacios ni guiones
        $this->matricula = $matricula !== null ? strtoupper(preg_replace('/[\s-]/', '', $matricula)) : null;
        $this->marca = $marca;
        $this->modelo = $modelo;
        $this->anio = $anio;
        $this->kilometraje = $kilometraje;
        $this->combustible = $combustible;
        $this->color = $color;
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

    public function toArray(): array
    {
        return get_object_vars($this);
    }

    private static function desdeFila(array $f): Vehiculo
    {
        return new Vehiculo((int)$f['id_vehiculo'], (int)$f['id_cliente'], $f['matricula'], $f['marca'],
                            $f['modelo'], (int)$f['anio'], (int)$f['kilometraje'], $f['combustible'], $f['color']);
    }

    private function validar(): void
    {
        if (empty($this->id_cliente) || empty($this->matricula) || empty($this->marca) || empty($this->modelo) || empty($this->anio)) {
            throw new Exception('Propietario, matrícula, marca, modelo y año son obligatorios.');
        }
        if ($this->anio < 1950 || $this->anio > (int)date('Y') + 1) {
            throw new Exception('El año del vehículo no es válido.');
        }
        if ($this->kilometraje < 0) {
            throw new Exception('El kilometraje no puede ser negativo.');
        }
        if (!in_array($this->combustible, self::COMBUSTIBLES, true)) {
            throw new Exception('Tipo de combustible no válido.');
        }
    }

    // ---------------------------------------------------------------- Lectura

    /**
     * FROM + WHERE de los listados. Filtros: id_cliente, texto (matrícula, marca, modelo o propietario).
     */
    private static function fromWhere(array $filtros, array &$params): string
    {
        $sql = ' FROM vehiculo v JOIN cliente c ON c.id_cliente = v.id_cliente WHERE 1=1';
        if (!empty($filtros['id_cliente'])) {
            $sql .= ' AND v.id_cliente = :id_cliente';
            $params[':id_cliente'] = (int)$filtros['id_cliente'];
        }
        if (!empty($filtros['texto'])) {
            $columnas = ['v.matricula', 'v.marca', 'v.modelo', "CONCAT(c.nombre, ' ', c.apellidos)"];
            $condiciones = [];
            foreach ($columnas as $i => $col) {
                $condiciones[] = "$col LIKE :t$i";
                $params[":t$i"] = '%' . $filtros['texto'] . '%';
            }
            $sql .= ' AND (' . implode(' OR ', $condiciones) . ')';
        }
        return $sql;
    }

    /**
     * Lista de vehículos con el nombre del propietario, opcionalmente paginada.
     */
    public static function getArray(array $filtros = [], bool $paginated = false, int $page = 1, int $offset = 10): array
    {
        $params = [];
        $sql = "SELECT v.*, CONCAT(c.nombre, ' ', c.apellidos) AS propietario"
             . self::fromWhere($filtros, $params) . ' ORDER BY v.marca, v.modelo';
        if ($paginated) {
            $sql .= ' LIMIT ' . (($page - 1) * $offset) . ', ' . $offset;
        }
        $stmt = Conexion::getConexion()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /** Número total de vehículos que cumplen los filtros (para el paginador) */
    public static function contar(array $filtros = []): int
    {
        $params = [];
        $stmt = Conexion::getConexion()->prepare('SELECT COUNT(*)' . self::fromWhere($filtros, $params));
        $stmt->execute($params);
        return (int)$stmt->fetchColumn();
    }

    public static function getById(int $id): ?Vehiculo
    {
        $stmt = Conexion::getConexion()->prepare('SELECT * FROM ' . self::$tableName . ' WHERE id_vehiculo = :id');
        $stmt->execute([':id' => $id]);
        $fila = $stmt->fetch();
        return $fila ? self::desdeFila($fila) : null;
    }

    // ------------------------------------------------------------------- CRUD

    public function insert(): int
    {
        $this->validar();
        $pdo = Conexion::getConexion();
        $stmt = $pdo->prepare('INSERT INTO ' . self::$tableName . '
            (id_cliente, matricula, marca, modelo, anio, kilometraje, combustible, color)
            VALUES (:id_cliente, :matricula, :marca, :modelo, :anio, :kilometraje, :combustible, :color)');
        $stmt->execute([
            ':id_cliente'  => $this->id_cliente,
            ':matricula'   => $this->matricula,
            ':marca'       => $this->marca,
            ':modelo'      => $this->modelo,
            ':anio'        => $this->anio,
            ':kilometraje' => $this->kilometraje,
            ':combustible' => $this->combustible,
            ':color'       => $this->color,
        ]);
        $this->id_vehiculo = (int)$pdo->lastInsertId();
        return $this->id_vehiculo;
    }

    public function update(): bool
    {
        if (empty($this->id_vehiculo)) {
            throw new Exception('Falta el identificador del vehículo.');
        }
        $this->validar();
        $stmt = Conexion::getConexion()->prepare('UPDATE ' . self::$tableName . '
            SET id_cliente = :id_cliente, matricula = :matricula, marca = :marca, modelo = :modelo, anio = :anio,
                kilometraje = :kilometraje, combustible = :combustible, color = :color
            WHERE id_vehiculo = :id');
        return $stmt->execute([
            ':id_cliente'  => $this->id_cliente,
            ':matricula'   => $this->matricula,
            ':marca'       => $this->marca,
            ':modelo'      => $this->modelo,
            ':anio'        => $this->anio,
            ':kilometraje' => $this->kilometraje,
            ':combustible' => $this->combustible,
            ':color'       => $this->color,
            ':id'          => $this->id_vehiculo,
        ]);
    }

    public function delete(): bool
    {
        if (empty($this->id_vehiculo)) {
            throw new Exception('Falta el identificador del vehículo.');
        }
        $stmt = Conexion::getConexion()->prepare('DELETE FROM ' . self::$tableName . ' WHERE id_vehiculo = :id');
        return $stmt->execute([':id' => $this->id_vehiculo]);
    }
}
