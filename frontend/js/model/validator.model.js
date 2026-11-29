// =========================================================================
// MODELO DE VALIDACIÓN (MVC - MODEL)
// Comprobaciones en el cliente antes de enviar los datos. El servidor vuelve a validar.
// =========================================================================

/** DNI (8 números + letra) o NIE (X/Y/Z + 7 números + letra) */
function validarDni(dni) {
    return /^([0-9]{8}|[XYZ][0-9]{7})[A-Z]$/.test(String(dni).trim().toUpperCase());
}

/** Teléfono español de 9 cifras */
function validarTelefono(telefono) {
    return /^[6789][0-9]{8}$/.test(String(telefono).replace(/\s/g, ''));
}

/** Matrícula actual (1234ABC) o antigua provincial (A1234BC) */
function validarMatricula(matricula) {
    const valor = String(matricula).toUpperCase().replace(/[\s-]/g, '');
    return /^[0-9]{4}[A-Z]{3}$/.test(valor) || /^[A-Z]{1,2}[0-9]{4}[A-Z]{0,2}$/.test(valor);
}

function validarEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

/**
 * Valida los datos de cliente comunes a registro y oficina.
 * Devuelve el mensaje del primer error o null si todo es correcto.
 */
function validarDatosCliente(d) {
    if (d.email !== undefined && !validarEmail(d.email)) return 'El email no es válido.';
    if (d.password !== undefined && d.password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
    if (!validarDni(d.dni)) return 'El DNI/NIE no es válido.';
    if (!validarTelefono(d.telefono)) return 'El teléfono debe tener 9 cifras.';
    if (!d.nombre.trim() || !d.apellidos.trim()) return 'Nombre y apellidos son obligatorios.';
    return null;
}
