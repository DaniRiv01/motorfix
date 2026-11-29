<?php
require_once __DIR__ . '/Conexion.php';

/**
 * Clase Cita
 * Modelo de la tabla `cita`: solicitud del cliente, asignación de mecánico y trabajo realizado.
 */
class Cita
{
    public const ESTADOS = ['pendiente', 'confirmada', 'en_proceso', 'finalizada', 'cancelada'];

    private ?int $id_cita;
    private ?int $id_vehiculo;
    private ?int $id_mecanico;
    private ?string $fecha_solicitud = null;
    private ?string $fecha_cita;
    private ?string $motivo;
    private string $estado;
    private float $horas_trabajo = 0;
    private float $coste_hora = 45;
    private ?string $materiales_usados = null;
    private float $coste_materiales = 0;

    private static string $tableName = 'cita';

    public function __construct(?int $id_cita = null, ?int $id_vehiculo = null, ?string $fecha_cita = null,
                                ?string $motivo = null, string $estado = 'pendiente', ?int $id_mecanico = null)
    {
        $this->id_cita = $id_cita;
        $this->id_vehiculo = $id_vehiculo;
        $this->fecha_cita = $fecha_cita;
        $this->motivo = $motivo;
        $this->estado = $estado;
        $this->id_mecanico = $id_mecanico;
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

    private static function desdeFila(array $f): Cita
    {
        $c = new Cita((int)$f['id_cita'], (int)$f['id_vehiculo'], $f['fecha_cita'], $f['motivo'], $f['estado'],
                      $f['id_mecanico'] !== null ? (int)$f['id_mecanico'] : null);
        $c->fecha_solicitud = $f['fecha_solicitud'];
        $c->horas_trabajo = (float)$f['horas_trabajo'];
        $c->coste_hora = (float)$f['coste_hora'];
        $c->materiales_usados = $f['materiales_usados'];
        $c->coste_materiales = (float)$f['coste_materiales'];
        return $c;
    }

    private function validar(): void
    {
        if (empty($this->id_vehiculo) || empty($this->fecha_cita) || empty(trim((string)$this->motivo))) {
            throw new Exception('Vehículo, fecha y motivo de la cita son obligatorios.');
        }
        if (strtotime($this->fecha_cita) === false) {
            throw new Exception('La fecha de la cita no es válida.');
        }
        if (!in_array($this->estado, self::ESTADOS, true)) {
            throw new Exception('Estado de cita no válido.');
        }
        if ($this->horas_trabajo < 0 || $this->coste_materiales < 0) {
            throw new Exception('Las horas y el coste de materiales no pueden ser negativos.');
        }
    }

    // ---------------------------------------------------------------- Lectura

    /**
     * FROM + WHERE de los listados.
     * Filtros: id_cliente, id_mecanico, estado, sin_factura, texto (matrícula, vehículo, motivo, cliente o mecánico).
     */
    private static function fromWhere(array $filtros, array &$params): string
    {
        $sql = ' FROM cita ci
                 JOIN vehiculo v  ON v.id_vehiculo = ci.id_vehiculo
                 JOIN cliente cl  ON cl.id_cliente = v.id_cliente
                 LEFT JOIN usuario m ON m.id_usuario = ci.id_mecanico
                 LEFT JOIN factura f ON f.id_cita = ci.id_cita
                 WHERE 1=1';
        if (!empty($filtros['id_cliente'])) {
            $sql .= ' AND v.id_cliente = :id_cliente';
            $params[':id_cliente'] = (int)$filtros['id_cliente'];
        }
        if (!empty($filtros['id_mecanico'])) {
            $sql .= ' AND ci.id_mecanico = :id_mecanico';
            $params[':id_mecanico'] = (int)$filtros['id_mecanico'];
        }
        if (!empty($filtros['estado'])) {
            $sql .= ' AND ci.estado = :estado';
            $params[':estado'] = $filtros['estado'];
        }
        if (!empty($filtros['sin_factura'])) {
            $sql .= ' AND f.id_factura IS NULL';
        }
        if (!empty($filtros['texto'])) {
            $columnas = ['v.matricula', 'v.marca', 'v.modelo', 'ci.motivo', "CONCAT(cl.nombre, ' ', cl.apellidos)", 'm.username'];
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
     * Lista de citas con datos del vehículo, cliente, mecánico y factura, opcionalmente paginada.
     * Con el filtro orden = 'trabajo' (hoja del mecánico) salen primero las citas en curso.
     */
    public static function getArray(array $filtros = [], bool $paginated = false, int $page = 1, int $offset = 10): array
    {
        $params = [];
        $orden = ($filtros['orden'] ?? '') === 'trabajo'
            ? " ORDER BY FIELD(ci.estado, 'en_proceso', 'confirmada', 'pendiente', 'finalizada', 'cancelada'), ci.fecha_cita"
            : ' ORDER BY ci.fecha_cita DESC';
        $sql = "SELECT ci.*, v.matricula, v.marca, v.modelo, v.id_cliente,
                       CONCAT(cl.nombre, ' ', cl.apellidos) AS cliente, m.username AS mecanico, f.id_factura"
             . self::fromWhere($filtros, $params) . $orden;
        if ($paginated) {
            $sql .= ' LIMIT ' . (($page - 1) * $offset) . ', ' . $offset;
        }
        $stmt = Conexion::getConexion()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /** Número total de citas que cumplen los filtros (para el paginador) */
    public static function contar(array $filtros = []): int
    {
        $params = [];
        $stmt = Conexion::getConexion()->prepare('SELECT COUNT(*)' . self::fromWhere($filtros, $params));
        $stmt->execute($params);
        return (int)$stmt->fetchColumn();
    }

    public static function getById(int $id): ?Cita
    {
        $stmt = Conexion::getConexion()->prepare('SELECT * FROM ' . self::$tableName . ' WHERE id_cita = :id');
        $stmt->execute([':id' => $id]);
        $fila = $stmt->fetch();
        return $fila ? self::desdeFila($fila) : null;
    }

    /** Indica si la cita ya tiene factura emitida */
    public function estaFacturada(): bool
    {
        $stmt = Conexion::getConexion()->prepare('SELECT COUNT(*) FROM factura WHERE id_cita = :id');
        $stmt->execute([':id' => $this->id_cita]);
        return (int)$stmt->fetchColumn() > 0;
    }

    // ------------------------------------------------------------------- CRUD

    public function insert(): int
    {
        $this->validar();
        $pdo = Conexion::getConexion();
        $stmt = $pdo->prepare('INSERT INTO ' . self::$tableName . ' (id_vehiculo, id_mecanico, fecha_cita, motivo, estado)
                               VALUES (:id_vehiculo, :id_mecanico, :fecha_cita, :motivo, :estado)');
        $stmt->execute([
            ':id_vehiculo' => $this->id_vehiculo,
            ':id_mecanico' => $this->id_mecanico,
            ':fecha_cita'  => $this->fecha_cita,
            ':motivo'      => $this->motivo,
            ':estado'      => $this->estado,
        ]);
        $this->id_cita = (int)$pdo->lastInsertId();
        return $this->id_cita;
    }

    public function update(): bool
    {
        if (empty($this->id_cita)) {
            throw new Exception('Falta el identificador de la cita.');
        }
        $this->validar();
        $stmt = Conexion::getConexion()->prepare('UPDATE ' . self::$tableName . '
            SET id_vehiculo = :id_vehiculo, id_mecanico = :id_mecanico, fecha_cita = :fecha_cita, motivo = :motivo,
                estado = :estado, horas_trabajo = :horas, coste_hora = :coste_hora,
                materiales_usados = :materiales, coste_materiales = :coste_materiales
            WHERE id_cita = :id');
        return $stmt->execute([
            ':id_vehiculo'      => $this->id_vehiculo,
            ':id_mecanico'      => $this->id_mecanico,
            ':fecha_cita'       => $this->fecha_cita,
            ':motivo'           => $this->motivo,
            ':estado'           => $this->estado,
            ':horas'            => $this->horas_trabajo,
            ':coste_hora'       => $this->coste_hora,
            ':materiales'       => $this->materiales_usados,
            ':coste_materiales' => $this->coste_materiales,
            ':id'               => $this->id_cita,
        ]);
    }

    public function delete(): bool
    {
        if (empty($this->id_cita)) {
            throw new Exception('Falta el identificador de la cita.');
        }
        $stmt = Conexion::getConexion()->prepare('DELETE FROM ' . self::$tableName . ' WHERE id_cita = :id');
        return $stmt->execute([':id' => $this->id_cita]);
    }
}
