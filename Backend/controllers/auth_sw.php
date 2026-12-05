<?php
/**
 * Servicio web de autenticación: login, registro público de clientes,
 * validación de sesión (check) y cierre de sesión (logout).
 */
require_once __DIR__ . '/init.php';

switch ($action) {
    case 'login':
        $email = trim((string)($datos['email'] ?? ''));
        $pass  = (string)($datos['password'] ?? '');
        $usuario = Usuario::login($email, $pass);
        $cliente = $usuario->rol === 'cliente' ? Cliente::getByUsuario($usuario->id) : null;

        Respuesta::ok('Sesión iniciada correctamente.', [
            'auth_key'   => $usuario->auth_key,
            'usuario'    => $usuario->toArray(),
            'cliente_id' => $cliente ? $cliente->id : null,
        ]);
        break;

    case 'register':
        $pdo = Conexion::getInstance();
        $pdo->beginTransaction();
        try {
            $nombre    = trim((string)($datos['nombre'] ?? ''));
            $apellidos = trim((string)($datos['apellidos'] ?? ''));
            $email     = trim((string)($datos['email'] ?? ''));
            $pass      = (string)($datos['password'] ?? '');

            $usuario = new Usuario(null, trim("$nombre $apellidos"), $email, 'cliente');
            $usuario->setPassword($pass);
            $usuario->insert();

            // Si ya existía ficha de cliente con ese DNI sin cuenta, se vincula
            $existente = Cliente::getByDni($datos['dni'] ?? '');
            if ($existente && empty($existente->usuario_id)) {
                $existente->usuario_id = $usuario->id;
                $existente->nombre     = $nombre;
                $existente->apellidos  = $apellidos;
                $existente->telefono   = $datos['telefono'] ?? $existente->telefono;
                $existente->email      = $email;
                $existente->direccion  = $datos['direccion'] ?? $existente->direccion;
                $existente->update();
            } else {
                $cliente = (new Cliente())->rellenar([
                    'usuario_id' => $usuario->id,
                    'dni'        => $datos['dni'] ?? '',
                    'nombre'     => $nombre,
                    'apellidos'  => $apellidos,
                    'telefono'   => $datos['telefono'] ?? '',
                    'email'      => $email,
                    'direccion'  => $datos['direccion'] ?? '',
                ]);
                $cliente->insert();
            }

            $pdo->commit();
        } catch (Exception $e) {
            $pdo->rollBack();
            throw $e;
        }

        $autenticado = Usuario::login($email, $pass);
        $ficha = Cliente::getByUsuario($autenticado->id);
        Respuesta::ok('Cuenta registrada correctamente.', [
            'auth_key'   => $autenticado->auth_key,
            'usuario'    => $autenticado->toArray(),
            'cliente_id' => $ficha ? $ficha->id : null,
        ]);
        break;

    case 'check':
        $usuario = Usuario::checkAuthKey($entrada['auth_key'] ?? '');
        if (!$usuario) {
            Respuesta::error('Sesión no válida.');
        }
        $cliente = $usuario->rol === 'cliente' ? Cliente::getByUsuario($usuario->id) : null;
        Respuesta::ok('Sesión activa.', [
            'usuario'    => $usuario->toArray(),
            'cliente_id' => $cliente ? $cliente->id : null,
        ]);
        break;

    case 'logout':
        $usuario = Usuario::checkAuthKey($entrada['auth_key'] ?? '');
        if ($usuario) {
            $usuario->logout();
        }
        Respuesta::ok('Sesión cerrada.');
        break;

    default:
        Respuesta::error('Acción no soportada.');
}
