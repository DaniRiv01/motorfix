<?php
require_once __DIR__ . '/Modelo.php';

/**
 * Cita e intervención de taller
 */
class Cita extends Modelo
{
    const ESTADOS = ['pendiente', 'confirmada', 'en_reparacion', 'finalizada', 'cancelada'];

    protected static $tabla = 'cita';

    protected $id;
    protected $vehiculo_id;
    protected $mecanico_id;
    protected $fecha;
    protected $motivo;
    protected $estado;
    protected $horas;
    protected $repuestos;
    protected $importe_repuestos;
    protected $observaciones;

    public function __construct($id = null, $vehiculo_id = null, $fecha = null, $motivo = null, $estado = 'pendiente')
    {
        $this->id = $id;
        $this->vehiculo_id = $vehiculo_id;
        $this->fecha = $fecha;
        $this->motivo = $motivo;
        $this->estado = $estado;
        $this->horas = 0;
        $this->importe_repuestos = 0;
    }

    /**
     * Listado paginado de citas con vehículo, cliente, mecánico y factura asociada
     */
    public static function getArray($filtros = [], $pagina = 1, $limite = 10)
    {
        $sql = "SELECT ci.*,
                       v.matricula, CONCAT(v.marca, ' ', v.modelo) AS vehiculo, v.cliente_id,
                       CONCAT(cl.nombre, ' ', cl.apellidos) AS cliente,
                       u.nombre AS mecanico,
                       f.id AS factura_id, f.numero AS factura_numero
                FROM cita ci
                JOIN vehiculo v ON v.id = ci.vehiculo_id
                JOIN cliente cl ON cl.id = v.cliente_id
                LEFT JOIN usuario u ON u.id = ci.mecanico_id
                LEFT JOIN factura f ON f.cita_id = ci.id
                WHERE 1 = 1";
        $params = [];

        if (!empty($filtros['cliente_id'])) {
            $sql .= ' AND v.cliente_id = :cliente';
            $params[':cliente'] = (int)$filtros['cliente_id'];
        }
        if (!empty($filtros['mecanico_id'])) {
            $sql .= ' AND ci.mecanico_id = :mecanico';
            $params[':mecanico'] = (int)$filtros['mecanico_id'];
        }
        if (!empty($filtros['estado'])) {
            $sql .= ' AND ci.estado = :estado';
            $params[':estado'] = $filtros['estado'];
        }
        if (!empty($filtros['texto'])) {
            $sql .= ' AND (v.matricula LIKE :t1 OR ci.motivo LIKE :t2 OR cl.nombre LIKE :t3 OR cl.apellidos LIKE :t4)';
            $texto = '%' . $filtros['texto'] . '%';
            $params += [':t1' => $texto, ':t2' => $texto, ':t3' => $texto, ':t4' => $texto];
        }

        return self::paginar($sql, $params, $pagina, $limite, 'ci.fecha DESC, ci.id DESC');
    }

    /**
     * Citas finalizadas que aún no tienen factura emitida
     */
    public static function getPendientesFacturar()
    {
        $sql = "SELECT ci.id, ci.fecha, ci.horas, ci.importe_repuestos,
                       CONCAT('#', ci.id, ' - ', v.matricula, ' (', cl.nombre, ' ', cl.apellidos, ') - ', DATE_FORMAT(ci.fecha, '%d/%m/%Y')) AS resumen
                FROM cita ci
                JOIN vehiculo v ON v.id = ci.vehiculo_id
                JOIN cliente cl ON cl.id = v.cliente_id
                LEFT JOIN factura f ON f.cita_id = ci.id
                WHERE ci.estado = 'finalizada' AND f.id IS NULL
                ORDER BY ci.fecha DESC";
        return Conexion::getInstance()->query($sql)->fetchAll();
    }

    /**
     * Conteo de citas agrupadas por estado
     */
    public static function contarPorEstado()
    {
        return Conexion::getInstance()
            ->query('SELECT estado, COUNT(*) AS total FROM cita GROUP BY estado')
            ->fetchAll(PDO::FETCH_KEY_PAIR);
    }

    private function validar()
    {
        if (empty($this->vehiculo_id)) throw new Exception('El vehículo es obligatorio.');
        if (empty($this->fecha)) throw new Exception('La fecha y hora son obligatorias.');
        if (empty($this->motivo)) throw new Exception('El motivo de la cita es obligatorio.');
        if (empty($this->estado)) $this->estado = 'pendiente';
        if (!in_array($this->estado, self::ESTADOS)) throw new Exception('El estado no es válido.');

        $this->horas = max(0, (float)($this->horas ?? 0));
        $this->importe_repuestos = max(0, (float)($this->importe_repuestos ?? 0));
        $this->mecanico_id = !empty($this->mecanico_id) ? (int)$this->mecanico_id : null;
    }

    private function valores()
    {
        return [
            ':vehiculo_id'       => (int)$this->vehiculo_id,
            ':mecanico_id'       => $this->mecanico_id,
            ':fecha'             => str_replace('T', ' ', $this->fecha),
            ':motivo'            => $this->motivo,
            ':estado'            => $this->estado,
            ':horas'             => $this->horas,
            ':repuestos'         => $this->repuestos,
            ':importe_repuestos' => $this->importe_repuestos,
            ':observaciones'     => $this->observaciones,
        ];
    }

    public function insert()
    {
        $this->validar();
        $pdo = Conexion::getInstance();
        $stmt = $pdo->prepare(
            'INSERT INTO cita (vehiculo_id, mecanico_id, fecha, motivo, estado, horas, repuestos, importe_repuestos, observaciones)
             VALUES (:vehiculo_id, :mecanico_id, :fecha, :motivo, :estado, :horas, :repuestos, :importe_repuestos, :observaciones)'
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
            'UPDATE cita SET vehiculo_id = :vehiculo_id, mecanico_id = :mecanico_id, fecha = :fecha, motivo = :motivo,
             estado = :estado, horas = :horas, repuestos = :repuestos, importe_repuestos = :importe_repuestos,
             observaciones = :observaciones WHERE id = :id'
        );
        $stmt->execute($this->valores() + [':id' => $this->id]);
        return $stmt->rowCount();
    }
}
