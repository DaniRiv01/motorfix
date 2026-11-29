<?php
/**
 * Punto de entrada raíz del proyecto MotorFix.
 * header() (función nativa PHP): envía una cabecera HTTP 302 Location relativa para redirigir directamente a `frontend/index.html` en cualquier servidor Apache/PHP sin depender de `mod_rewrite`.
 */
header('Location: frontend/index.html');
// exit (constructo nativo PHP): detiene inmediatamente la ejecución tras emitir la redirección HTTP.
exit;
