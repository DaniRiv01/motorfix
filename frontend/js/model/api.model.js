// =========================================================================
// MODELO DE COMUNICACIÓN CON LOS SERVICIOS WEB (MVC - MODEL)
// Todas las peticiones AJAX pasan por aquí: fetch() + JSON, sin recargar la página.
// =========================================================================

const URL_SERVICIOS = '../backend/controller/';

/**
 * Llama a un servicio web PHP y devuelve su respuesta { success, msg, data }.
 * El auth_key se envía como un parámetro más del cuerpo JSON.
 *
 * @param {string} servicio  Nombre del archivo, p. ej. 'cita_sw.php'
 * @param {string} action    Acción a realizar ('get', 'insert', 'update'...)
 * @param {object} data      Datos de la operación
 * @param {object} listado   Opcional, para listados: { filters, paginated, page, offset }
 * @param {boolean} silencioso true para no mostrar la rueda de carga global (las tablas usan su propio esqueleto)
 */
async function peticionSW(servicio, action, data = {}, listado = {}, silencioso = false) {
    if (!silencioso && typeof iniciarCargaGlobal === 'function') iniciarCargaGlobal();
    try {
        const response = await fetch(URL_SERVICIOS + servicio, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, auth_key: obtenerToken(), data, ...listado })
        });

        // 401: token inválido o caducado -> vuelta al login
        if (response.status === 401) {
            limpiarSesion();
            window.location.href = 'auth.html';
        }
        return await response.json();
    } catch (error) {
        console.error('Error en la petición:', error);
        return { success: false, msg: 'No se ha podido conectar con el servidor.', data: [] };
    } finally {
        if (!silencioso && typeof finalizarCargaGlobal === 'function') finalizarCargaGlobal();
    }
}
