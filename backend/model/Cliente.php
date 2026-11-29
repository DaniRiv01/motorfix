<?php
require_once __DIR__ . '/Conexion.php';

/**
 * Clase Cliente
 * Modelo de la tabla `cliente`: datos personales, vinculados 1:1 con un usuario de rol cliente.
 */
class Cliente
{
    private ?int $id_cliente;
    private ?int $id_usuario;
    private ?string $dni;
    private ?string $nombre;
    private ?string $apellidos;
    private ?string $telefono;
    private ?string $direccion;

    private static string $tableName = 'cliente';

    public function __construct(?int $id_cliente = null, ?int $id_usuario = null, ?string $dni = null,
                                ?string $nombre = null, ?string $apellidos = null, ?string $telefono = null,
                                ?string $direccion = null)
    {
        $this->id_cliente = $id_cliente;
        $this->id_usuario = $id_usuario;
        $this->dni = $dni !== null ? strtoupper(trim($dni)) : null;
        $this->nombre = $nombre;
        $this->apellidos = $apellidos;
        $this->telefono = $telefono;
        $this->direccion = $direccion;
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
        return [
            'id_cliente' => $this->id_cliente,
            'id_usuario' => $this->id_usuario,
            'dni'        => $this->dni,
            'nombre'     => $this->nombre,
            'apellidos'  => $this->apellidos,
            'telefono'   => $this->telefono,
            'direccion'  => $this->direccion,
        ];
    }

    private static function desdeFila(array $f): Cliente
    {
        return new Cliente((int)$f['id_cliente'], (int)$f['id_usuario'], $f['dni'], $f['nombre'],
                           $f['apellidos'], $f['telefono'], $f['direccion']);
    }

    /** Comprueba los campos obligatorios y el formato del DNI */
    private function validar(): void
    {
        if (empty($this->dni) || empty($this->nombre) || empty($this->apellidos) || empty($this->telefono)) {
            throw new Exception('DNI, nombre, apellidos y teléfono son obligatorios.');
        }
        if (!preg_match('/^([0-9]{8}|[XYZ][0-9]{7})[A-Z]$/', $this->dni)) {
            throw new Exception('El DNI/NIE no tiene un formato válido.');
        }
    }

    // ---------------------------------------------------------------- Lectura

    /**
     * FROM + WHERE de los listados. Filtro: texto (DNI, nombre, apellidos, email o teléfono).
     * Con sentencias preparadas nativas cada marcador solo puede usarse una vez (:t1, :t2...).
     */
    private static function fromWhere(array $filtros, array &$params): string
    {
        $sql = ' FROM cliente c JOIN usuario u ON u.id_usuario = c.id_usuario WHERE 1=1';
        if (!empty($filtros['texto'])) {
            $columnas = ['c.dni', 'c.nombre', 'c.apellidos', 'u.email', 'c.telefono'];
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
     * Lista de clientes con su email y número de vehículos, opcionalmente paginada.
     */
    public static function getArray(array $filtros = [], bool $paginated = false, int $page = 1, int $offset = 10): array
    {
        $params = [];
        $sql = 'SELECT c.*, u.email, u.username, u.activo,
                       (SELECT COUNT(*) FROM vehiculo v WHERE v.id_cliente = c.id_cliente) AS num_vehiculos'
             . self::fromWhere($filtros, $params) . ' ORDER BY c.apellidos, c.nombre';
        if ($paginated) {
            $sql .= ' LIMIT ' . (($page - 1) * $offset) . ', ' . $offset;
        }
        $stmt = Conexion::getConexion()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /** Número total de clientes que cumplen los filtros (para el paginador) */
    public static function contar(array $filtros = []): int
    {
        $params = [];
        $stmt = Conexion::getConexion()->prepare('SELECT COUNT(*)' . self::fromWhere($filtros, $params));
        $stmt->execute($params);
        return (int)$stmt->fetchColumn();
    }

    public static function getById(int $id): ?Cliente
    {
        $stmt = Conexion::getConexion()->prepare('SELECT * FROM ' . self::$tableName . ' WHERE id_cliente = :id');
        $stmt->execute([':id' => $id]);
        $fila = $stmt->fetch();
        return $fila ? self::desdeFila($fila) : null;
    }

    public static function getByUsuario(int $idUsuario): ?Cliente
    {
        $stmt = Conexion::getConexion()->prepare('SELECT * FROM ' . self::$tableName . ' WHERE id_usuario = :id');
        $stmt->execute([':id' => $idUsuario]);
        $fila = $stmt->fetch();
        return $fila ? self::desdeFila($fila) : null;
    }

    // ------------------------------------------------------------------- CRUD

    public function insert(): int
    {
        $this->validar();
        $pdo = Conexion::getConexion();
        $stmt = $pdo->prepare('INSERT INTO ' . self::$tableName . ' (id_usuario, dni, nombre, apellidos, telefono, direccion)
                               VALUES (:id_usuario, :dni, :nombre, :apellidos, :telefono, :direccion)');
        $stmt->execute([
            ':id_usuario' => $this->id_usuario,
            ':dni'        => $this->dni,
            ':nombre'     => $this->nombre,
            ':apellidos'  => $this->apellidos,
            ':telefono'   => $this->telefono,
            ':direccion'  => $this->direccion,
        ]);
        $this->id_cliente = (int)$pdo->lastInsertId();
        return $this->id_cliente;
    }

    public function update(): bool
    {
        if (empty($this->id_cliente)) {
            throw new Exception('Falta el identificador del cliente.');
        }
        $this->validar();
        $stmt = Conexion::getConexion()->prepare('UPDATE ' . self::$tableName . '
            SET dni = :dni, nombre = :nombre, apellidos = :apellidos, telefono = :telefono, direccion = :direccion
            WHERE id_cliente = :id');
        return $stmt->execute([
            ':dni'       => $this->dni,
            ':nombre'    => $this->nombre,
            ':apellidos' => $this->apellidos,
            ':telefono'  => $this->telefono,
            ':direccion' => $this->direccion,
            ':id'        => $this->id_cliente,
        ]);
    }

    public function delete(): bool
    {
        if (empty($this->id_cliente)) {
            throw new Exception('Falta el identificador del cliente.');
        }
        $stmt = Conexion::getConexion()->prepare('DELETE FROM ' . self::$tableName . ' WHERE id_cliente = :id');
        return $stmt->execute([':id' => $this->id_cliente]);
    }
}
