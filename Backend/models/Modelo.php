<?php
/**
 * Clase base de los modelos.
 * Accesores mágicos, utilidades comunes y paginación en servidor.
 */
abstract class Modelo
{
    protected static $tabla = '';

    public function __get($propiedad)
    {
        return property_exists($this, $propiedad) ? $this->$propiedad : null;
    }

    public function __set($propiedad, $valor)
    {
        if (property_exists($this, $propiedad)) {
            $this->$propiedad = $valor;
        }
    }

    /**
     * Asigna los valores de un array a los atributos del objeto
     */
    public function rellenar(array $datos)
    {
        foreach ($datos as $clave => $valor) {
            $this->__set($clave, is_string($valor) ? (trim($valor) === '' ? null : trim($valor)) : $valor);
        }
        return $this;
    }

    public function toArray()
    {
        return get_object_vars($this);
    }

    /**
     * Busca un registro por id y devuelve el objeto o null
     */
    public static function getById($id)
    {
        $stmt = Conexion::getInstance()->prepare('SELECT * FROM ' . static::$tabla . ' WHERE id = :id');
        $stmt->execute([':id' => (int)$id]);
        $fila = $stmt->fetch();
        return $fila ? (new static())->rellenar($fila) : null;
    }

    /**
     * Elimina el registro instanciado
     */
    public function delete()
    {
        if (empty($this->id)) {
            throw new Exception('Falta el identificador.');
        }
        $stmt = Conexion::getInstance()->prepare('DELETE FROM ' . static::$tabla . ' WHERE id = :id');
        $stmt->execute([':id' => $this->id]);
        return $stmt->rowCount();
    }

    /**
     * Número total de registros de la tabla
     */
    public static function total()
    {
        return (int)Conexion::getInstance()->query('SELECT COUNT(*) FROM ' . static::$tabla)->fetchColumn();
    }

    /**
     * Ejecuta una consulta paginada en el servidor (LIMIT / OFFSET)
     * y devuelve las filas junto con los datos de paginación.
     */
    protected static function paginar($sql, $params, $pagina, $limite, $orden)
    {
        $pdo = Conexion::getInstance();

        $stmt = $pdo->prepare("SELECT COUNT(*) FROM ($sql) AS t");
        $stmt->execute($params);
        $total = (int)$stmt->fetchColumn();

        $paginas = max(1, (int)ceil($total / $limite));
        $pagina = min($pagina, $paginas);
        $offset = ($pagina - 1) * $limite;

        $stmt = $pdo->prepare("$sql ORDER BY $orden LIMIT " . (int)$limite . ' OFFSET ' . (int)$offset);
        $stmt->execute($params);

        return [
            'items' => $stmt->fetchAll(),
            'paginacion' => [
                'pagina'  => $pagina,
                'limite'  => $limite,
                'total'   => $total,
                'paginas' => $paginas,
            ],
        ];
    }
}
