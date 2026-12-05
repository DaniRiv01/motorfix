/**
 * Modelo del Frontend: cliente AJAX con fetch() y gestión del auth_key en localStorage.
 */
const Api = {
    BASE: '../../Backend/controllers/',

    getToken() {
        return localStorage.getItem('auth_key') || '';
    },

    getSesion() {
        try {
            return JSON.parse(localStorage.getItem('usuario') || 'null');
        } catch (e) {
            return null;
        }
    },

    guardarSesion(datos) {
        localStorage.setItem('auth_key', datos.auth_key);
        localStorage.setItem('usuario', JSON.stringify(datos.usuario));
    },

    limpiarSesion() {
        localStorage.removeItem('auth_key');
        localStorage.removeItem('usuario');
    },

    async post(endpoint, action, payload = {}) {
        const cuerpo = Object.assign({ action, auth_key: this.getToken() }, payload);
        const res = await fetch(this.BASE + endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cuerpo),
        });
        const json = await res.json();
        if (json.no_auth) {
            this.limpiarSesion();
            window.location.href = 'auth.html';
        }
        return json;
    },
};
