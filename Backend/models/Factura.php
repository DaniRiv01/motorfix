<?php
require_once __DIR__ . '/Modelo.php';

/**
 * Factura generada a partir de una cita finalizada.
 * Desglosa mano de obra, repuestos, subtotal, IVA (21%) y total.
 */
class Factura extends Modelo
{
    const IVA_PORCENTAJE = 0.21;
    const PRECIO_HORA_DEFECTO = 42.00;

    protected static $tabla = 'factura';

    protected $id;
    protected $cita_id;
    protected $numero;
    protected $fecha;
    protected $horas;
    protected $precio_hora;
    protected $mano_obra;
    protected $repuestos;
    protected $subtotal;
    protected $iva;
    protected $total;
    protected $pagada;

    public function __construct($id = null, $cita_id = null, $precio_hora = self::PRECIO_HORA_DEFECTO)
    {
        $this->id = $id;
        $this->cita_id = $cita_id;
        $this->precio_hora = $precio_hora;
        $this->pagada = 0;
    }

    /**
     * Listado paginado de facturas con datos del cliente y vehículo
     */
    public static function getArray($filtros = [], $pagina = 1, $limite = 10)
    {
        $sql = "SELECT f.*,
                       ci.motivo, ci.repuestos AS detalle_repuestos,
                       v.matricula, CONCAT(v.marca, ' ', v.modelo) AS vehiculo,
                       CONCAT(cl.nombre, ' ', cl.apellidos) AS cliente, cl.dni
                FROM factura f
                JOIN cita ci ON ci.id = f.cita_id
                JOIN vehiculo v ON v.id = ci.vehiculo_id
                JOIN cliente cl ON cl.id = v.cliente_id
                WHERE 1 = 1";
        $params = [];

        if (!empty($filtros['cliente_id'])) {
            $sql .= ' AND v.cliente_id = :cliente';
            $params[':cliente'] = (int)$filtros['cliente_id'];
        }
        if (isset($filtros['pagada']) && $filtros['pagada'] !== '') {
            $sql .= ' AND f.pagada = :pagada';
            $params[':pagada'] = (int)$filtros['pagada'];
        }
        if (!empty($filtros['texto'])) {
            $sql .= ' AND (f.numero LIKE :t1 OR v.matricula LIKE :t2 OR cl.nombre LIKE :t3 OR cl.apellidos LIKE :t4)';
            $texto = '%' . $filtros['texto'] . '%';
            $params += [':t1' => $texto, ':t2' => $texto, ':t3' => $texto, ':t4' => $texto];
        }

        return self::paginar($sql, $params, $pagina, $limite, 'f.id DESC');
    }

    public static function getByCita($citaId)
    {
        $stmt = Conexion::getInstance()->prepare('SELECT * FROM factura WHERE cita_id = :cita');
        $stmt->execute([':cita' => (int)$citaId]);
        $fila = $stmt->fetch();
        return $fila ? (new self())->rellenar($fila) : null;
    }

    /**
     * Genera el siguiente número correlativo anual (MF-AAAA-0001)
     */
    private static function siguienteNumero()
    {
        $anio = date('Y');
        $stmt = Conexion::getInstance()->prepare('SELECT COUNT(*) FROM factura WHERE numero LIKE :prefijo');
        $stmt->execute([':prefijo' => "MF-$anio-%"]);
        $correlativo = (int)$stmt->fetchColumn() + 1;
        return sprintf('MF-%s-%04d', $anio, $correlativo);
    }

    /**
     * Calcula automáticamente los importes a partir de la cita finalizada
     */
    public function calcularDesdeCita(Cita $cita)
    {
        if ($cita->estado !== 'finalizada') {
            throw new Exception('Solo se pueden facturar intervenciones finalizadas.');
        }
        $this->cita_id = $cita->id;
        $this->horas = round((float)$cita->horas, 2);
        $this->precio_hora = round(max(0, (float)($this->precio_hora ?: self::PRECIO_HORA_DEFECTO)), 2);
        $this->mano_obra = round($this->horas * $this->precio_hora, 2);
        $this->repuestos = round((float)$cita->importe_repuestos, 2);
        $this->subtotal = round($this->mano_obra + $this->repuestos, 2);
        $this->iva = round($this->subtotal * self::IVA_PORCENTAJE, 2);
        $this->total = round($this->subtotal + $this->iva, 2);
        $this->fecha = $this->fecha ?: date('Y-m-d');
        $this->numero = $this->numero ?: self::siguienteNumero();
    }

    public function insert()
    {
        if (empty($this->cita_id)) throw new Exception('La cita es obligatoria.');
        if (self::getByCita($this->cita_id)) throw new Exception('Esta cita ya tiene una factura emitida.');

        $cita = Cita::getById($this->cita_id);
        if (!$cita) throw new Exception('La cita indicada no existe.');
        $this->calcularDesdeCita($cita);

        $pdo = Conexion::getInstance();
        $stmt = $pdo->prepare(
            'INSERT INTO factura (cita_id, numero, fecha, horas, precio_hora, mano_obra, repuestos, subtotal, iva, total, pagada)
             VALUES (:cita_id, :numero, :fecha, :horas, :precio_hora, :mano_obra, :repuestos, :subtotal, :iva, :total, :pagada)'
        );
        $stmt->execute([
            ':cita_id'     => $this->cita_id,
            ':numero'      => $this->numero,
            ':fecha'       => $this->fecha,
            ':horas'       => $this->horas,
            ':precio_hora' => $this->precio_hora,
            ':mano_obra'   => $this->mano_obra,
            ':repuestos'   => $this->repuestos,
            ':subtotal'    => $this->subtotal,
            ':iva'         => $this->iva,
            ':total'       => $this->total,
            ':pagada'      => (int)$this->pagada,
        ]);
        $this->id = (int)$pdo->lastInsertId();
        return $this->id;
    }

    public function update()
    {
        if (empty($this->id)) throw new Exception('Falta el identificador.');
        $stmt = Conexion::getInstance()->prepare('UPDATE factura SET pagada = :pagada WHERE id = :id');
        $stmt->execute([':pagada' => (int)$this->pagada, ':id' => $this->id]);
        return $stmt->rowCount();
    }

    /**
     * Resumen económico para el panel de administración
     */
    public static function resumenEconomico()
    {
        $sql = 'SELECT COUNT(*) AS emitidas,
                       COALESCE(SUM(total), 0) AS facturado,
                       COALESCE(SUM(CASE WHEN pagada = 1 THEN total ELSE 0 END), 0) AS cobrado,
                       COALESCE(SUM(CASE WHEN pagada = 0 THEN total ELSE 0 END), 0) AS pendiente
                FROM factura';
        return Conexion::getInstance()->query($sql)->fetch();
    }
}
