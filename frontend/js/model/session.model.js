// =========================================================================
// MODELO DE SESIÓN (MVC - MODEL)
// Guarda el auth_key y los datos del usuario en localStorage (recordar sesión)
// o en sessionStorage (solo mientras la pestaña esté abierta).
// =========================================================================

/**
 * Guarda la respuesta del login: { auth_key, usuario, cliente }.
 */
function guardarSesion(datos, recordar) {
    limpiarSesion();
    const storage = recordar ? localStorage : sessionStorage;
    storage.setItem('motorfix_auth_key', datos.auth_key);
    storage.setItem('motorfix_usuario', JSON.stringify(datos.usuario));
}

/** Devuelve el auth_key guardado o cadena vacía */
function obtenerToken() {
    return localStorage.getItem('motorfix_auth_key') || sessionStorage.getItem('motorfix_auth_key') || '';
}

/** Devuelve el objeto usuario guardado ({ id_usuario, username, email, rol }) o null */
function obtenerUsuario() {
    const raw = localStorage.getItem('motorfix_usuario') || sessionStorage.getItem('motorfix_usuario');
    try {
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

/** Borra cualquier rastro de sesión del navegador */
function limpiarSesion() {
    ['motorfix_auth_key', 'motorfix_usuario'].forEach(clave => {
        localStorage.removeItem(clave);
        sessionStorage.removeItem(clave);
    });
}
