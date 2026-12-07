<?php
/**
 * Servicio web de gestión de usuarios, roles y métricas del taller
 */
require_once __DIR__ . '/init.php';
require_once __DIR__ . '/auth.inc.php';

switch ($action) {
    case 'get':
        exigirRol(['admin']);
        Respuesta::listado('Listado de usuarios.', Usuario::getArray($filtros, $pagina, $limite));
        break;

    case 'mecanicos':
        exigirRol(['admin', 'oficina']);
        Respuesta::ok('Lista de mecánicos.', Usuario::getLista('mecanico'));
        break;

    case 'metricas':
        exigirRol(['admin']);
        Respuesta::ok('Métricas del taller.', [
            'usuarios'  => Usuario::total(),
            'clientes'  => Cliente::total(),
            'vehiculos' => Vehiculo::total(),
            'citas'     => Cita::total(),
            'por_rol'   => Usuario::contarPorRol(),
            'por_cita'  => Cita::contarPorEstado(),
            'facturas'  => Factura::resumenEconomico(),
        ]);
        break;

    case 'insert':
        exigirRol(['admin']);
        $usuario = new Usuario(
            null,
            $datos['nombre'] ?? '',
            $datos['email'] ?? '',
            $datos['rol'] ?? 'cliente'
        );
        $usuario->setPassword($datos['password'] ?? '');
        $usuario->insert();
        Respuesta::ok('Usuario creado correctamente.', $usuario->toArray());
        break;

    case 'update':
        exigirRol(['admin']);
        $usuario = Usuario::getById($datos['id'] ?? 0);
        if (!$usuario) Respuesta::error('El usuario no existe.');
        if ($usuario->id == $usuarioActual->id && ($datos['rol'] ?? 'admin') !== 'admin') {
            Respuesta::error('No puedes quitarte el rol de administrador a ti mismo.');
        }
        $usuario->nombre = $datos['nombre'] ?? $usuario->nombre;
        $usuario->email  = $datos['email'] ?? $usuario->email;
        $usuario->rol    = $datos['rol'] ?? $usuario->rol;
        if (!empty($datos['password'])) {
            $usuario->setPassword($datos['password']);
        }
        $usuario->update();
        Respuesta::ok('Usuario actualizado correctamente.', $usuario->toArray());
        break;

    case 'delete':
        exigirRol(['admin']);
        $id = (int)($datos['id'] ?? 0);
        if ($id === (int)$usuarioActual->id) {
            Respuesta::error('No puedes eliminar tu propio usuario.');
        }
        $usuario = Usuario::getById($id);
        if (!$usuario) Respuesta::error('El usuario no existe.');
        $usuario->delete();
        Respuesta::ok('Usuario eliminado correctamente.');
        break;

    default:
        Respuesta::error('Acción no soportada.');
}
