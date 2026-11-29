<?php
require_once __DIR__ . '/Conexion.php';
require_once __DIR__ . '/Cita.php';

/**
 * Clase Factura
 * Modelo de la tabla `factura`. Se genera automáticamente a partir de una cita finalizada:
 * mano de obra (horas x coste/hora) + repuestos = subtotal; IVA 21 %; total.
 */
class Factura
{
    public const IVA = 0.21;

    private ?int $id_factura;
    private ?int $id_cita;
    private ?string $numero_factura;
    private ?string $fecha_emision = null;
    private float $importe_mano_obra;
    private float $importe_repuestos;
    private float $subtotal;
    private float $iva;
    private float $total;
    private int $pagada;

    private static string $tableName = 'factura';

    public function __construct(?int $id_factura = null, ?int $id_cita = null, ?string $numero_factura = null,
                                float $importe_mano_obra = 0, float $importe_repuestos = 0, int $pagada = 0)
    {
        $this->id_factura = $id_factura;
        $this->id_cita = $id_cita;
        $this->numero_factura = $numero_factura;
        $this->importe_mano_obra = $importe_mano_obra;
        $this->importe_repuestos = $importe_repuestos;
        $this->pagada = $pagada;
        $this->calcularTotales();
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

    /** Subtotal, IVA (21 %) y total redondeados a céntimos */
    public function calcularTotales(): void
    {
        $this->subtotal = round($this->importe_mano_obra + $this->importe_repuestos, 2);
        $this->iva = round($this->subtotal * self::IVA, 2);
        $this->total = round($this->subtotal + $this->iva, 2);
    }

    private static function desdeFila(array $f): Factura
    {
        $fa = new Factura((int)$f['id_factura'], (int)$f['id_cita'], $f['numero_factura'],
                          (float)$f['importe_mano_obra'], (float)$f['importe_repuestos'], (int)$f['pagada']);
        $fa->fecha_emision = $f['fecha_emision'];
        return $fa;
    }

    // ---------------------------------------------------------------- Lectura

    /**
     * FROM + WHERE de los listados. Filtros: id_cliente, pagada, texto (número, cliente, matrícula o motivo).
     */
    private static function fromWhere(array $filtros, array &$params): string
    {
        $sql = ' FROM factura f
                 JOIN cita ci    ON ci.id_cita = f.id_cita
                 JOIN vehiculo v ON v.id_vehiculo = ci.id_vehiculo
                 JOIN cliente cl ON cl.id_cliente = v.id_cliente
                 WHERE 1=1';
        if (!empty($filtros['id_cliente'])) {
            $sql .= ' AND v.id_cliente = :id_cliente';
            $params[':id_cliente'] = (int)$filtros['id_cliente'];
        }
        if (isset($filtros['pagada']) && $filtros['pagada'] !== '') {
            $sql .= ' AND f.pagada = :pagada';
            $params[':pagada'] = (int)$filtros['pagada'];
        }
        if (!empty($filtros['texto'])) {
            $columnas = ['f.numero_factura', "CONCAT(cl.nombre, ' ', cl.apellidos)", 'v.matricula', 'ci.motivo'];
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
     * Lista de facturas con datos de la cita, vehículo y cliente, opcionalmente paginada.
     */
    public static function getArray(array $filtros = [], bool $paginated = false, int $page = 1, int $offset = 10): array
    {
        $params = [];
        $sql = "SELECT f.*, ci.motivo, v.matricula, v.marca, v.modelo, CONCAT(cl.nombre, ' ', cl.apellidos) AS cliente"
             . self::fromWhere($filtros, $params) . ' ORDER BY f.fecha_emision DESC';
        if ($paginated) {
            $sql .= ' LIMIT ' . (($page - 1) * $offset) . ', ' . $offset;
        }
        $stmt = Conexion::getConexion()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /** Número total de facturas que cumplen los filtros (para el paginador) */
    public static function contar(array $filtros = []): int
    {
        $params = [];
        $stmt = Conexion::getConexion()->prepare('SELECT COUNT(*)' . self::fromWhere($filtros, $params));
        $stmt->execute($params);
        return (int)$stmt->fetchColumn();
    }

    public static function getById(int $id): ?Factura
    {
        $stmt = Conexion::getConexion()->prepare('SELECT * FROM ' . self::$tableName . ' WHERE id_factura = :id');
        $stmt->execute([':id' => $id]);
        $fila = $stmt->fetch();
        return $fila ? self::desdeFila($fila) : null;
    }

    /**
     * Genera y guarda la factura de una cita finalizada que aún no esté facturada.
     */
    public static function generarDesdeCita(int $idCita): Factura
    {
        $cita = Cita::getById($idCita);
        if ($cita === null) {
            throw new Exception('La cita no existe.');
        }
        if ($cita->estado !== 'finalizada') {
            throw new Exception('Solo se pueden facturar citas finalizadas.');
        }
        if ($cita->estaFacturada()) {
            throw new Exception('Esta cita ya tiene factura.');
        }

        $manoObra = round($cita->horas_trabajo * $cita->coste_hora, 2);
        $factura = new Factura(null, $idCita, self::siguienteNumero(), $manoObra, $cita->coste_materiales);
        $factura->insert();
        return $factura;
    }

    /** Número correlativo por año: MF-2026-0001, MF-2026-0002... */
    private static function siguienteNumero(): string
    {
        $prefijo = 'MF-' . date('Y') . '-';
        $stmt = Conexion::getConexion()->prepare('SELECT MAX(numero_factura) FROM ' . self::$tableName . ' WHERE numero_factura LIKE :p');
        $stmt->execute([':p' => $prefijo . '%']);
        $ultimo = $stmt->fetchColumn();
        $n = $ultimo ? (int)substr($ultimo, strlen($prefijo)) + 1 : 1;
        return $prefijo . str_pad((string)$n, 4, '0', STR_PAD_LEFT);
    }

    // ------------------------------------------------------------------- CRUD

    public function insert(): int
    {
        if (empty($this->id_cita) || empty($this->numero_factura)) {
            throw new Exception('Faltan la cita o el número de factura.');
        }
        $this->calcularTotales();
        $pdo = Conexion::getConexion();
        $stmt = $pdo->prepare('INSERT INTO ' . self::$tableName . '
            (id_cita, numero_factura, importe_mano_obra, importe_repuestos, subtotal, iva, total, pagada)
            VALUES (:id_cita, :numero, :mano_obra, :repuestos, :subtotal, :iva, :total, :pagada)');
        $stmt->execute([
            ':id_cita'   => $this->id_cita,
            ':numero'    => $this->numero_factura,
            ':mano_obra' => $this->importe_mano_obra,
            ':repuestos' => $this->importe_repuestos,
            ':subtotal'  => $this->subtotal,
            ':iva'       => $this->iva,
            ':total'     => $this->total,
            ':pagada'    => $this->pagada,
        ]);
        $this->id_factura = (int)$pdo->lastInsertId();
        return $this->id_factura;
    }

    public function update(): bool
    {
        if (empty($this->id_factura)) {
            throw new Exception('Falta el identificador de la factura.');
        }
        $this->calcularTotales();
        $stmt = Conexion::getConexion()->prepare('UPDATE ' . self::$tableName . '
            SET importe_mano_obra = :mano_obra, importe_repuestos = :repuestos, subtotal = :subtotal,
                iva = :iva, total = :total, pagada = :pagada
            WHERE id_factura = :id');
        return $stmt->execute([
            ':mano_obra' => $this->importe_mano_obra,
            ':repuestos' => $this->importe_repuestos,
            ':subtotal'  => $this->subtotal,
            ':iva'       => $this->iva,
            ':total'     => $this->total,
            ':pagada'    => $this->pagada,
            ':id'        => $this->id_factura,
        ]);
    }

    public function delete(): bool
    {
        if (empty($this->id_factura)) {
            throw new Exception('Falta el identificador de la factura.');
        }
        $stmt = Conexion::getConexion()->prepare('DELETE FROM ' . self::$tableName . ' WHERE id_factura = :id');
        return $stmt->execute([':id' => $this->id_factura]);
    }
}
