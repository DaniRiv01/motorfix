<?php
/**
 * Servicio web de autenticación.
 * Acciones: login, registro (alta pública de clientes), logout.
 */
require_once __DIR__ . '/respuesta.php';
require_once __DIR__ . '/../model/Usuario.php';
require_once __DIR__ . '/../model/Cliente.php';

// Parámetros de la petición fetch: { action, auth_key, data }
$data    = leerPeticion();
$action  = $data['action'] ?? '';
$arrData = $data['data'] ?? [];

/** Datos que se devuelven al iniciar sesión */
function datosSesion(Usuario $u): array
{
    $cliente = $u->rol === 'cliente' ? Cliente::getByUsuario($u->id_usuario) : null;
    return [
        'auth_key' => $u->auth_key,
        'usuario'  => $u->toArray(),
        'cliente'  => $cliente ? $cliente->toArray() : null,
    ];
}

try {
    switch ($action) {
        case 'login':
            $email = trim($arrData['email'] ?? '');
            $password = $arrData['password'] ?? '';
            if ($email === '' || $password === '') {
                throw new Exception('Introduce email y contraseña.');
            }
            $usuario = Usuario::login($email, $password);
            if ($usuario === null) {
                throw new Exception('Email o contraseña incorrectos.');
            }
            responder(true, 'Bienvenido, ' . $usuario->username . '.', datosSesion($usuario));
            break;

        case 'registro':
            if (!filter_var($arrData['email'] ?? '', FILTER_VALIDATE_EMAIL)) {
                throw new Exception('El email no es válido.');
            }
            $pdo = Conexion::getConexion();
            $pdo->beginTransaction(); // usuario + cliente se crean juntos o ninguno
            try {
                $usuario = new Usuario(null, trim($arrData['username'] ?? ''), trim($arrData['email']), 'cliente');
                $usuario->setPassword($arrData['password'] ?? '');
                $usuario->insert();

                $cliente = new Cliente(null, $usuario->id_usuario, $arrData['dni'] ?? null, trim($arrData['nombre'] ?? ''),
                                       trim($arrData['apellidos'] ?? ''), trim($arrData['telefono'] ?? ''),
                                       trim($arrData['direccion'] ?? '') ?: null);
                $cliente->insert();
                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }
            // Tras registrarse entra directamente
            $usuario->generarAuthKey();
            responder(true, 'Cuenta creada correctamente.', datosSesion($usuario));
            break;

        case 'logout':
            $usuario = Usuario::checkAuthKey($data['auth_key'] ?? null);
            if ($usuario) {
                $usuario->borrarAuthKey();
            }
            responder(true, 'Sesión cerrada.');
            break;

        default:
            responder(false, 'Acción no soportada.');
    }
} catch (Throwable $e) {
    responder(false, mensajeError($e));
}
