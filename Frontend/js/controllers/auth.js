/**
 * Controlador de vista de autenticación (Login y Registro de clientes)
 */
document.addEventListener('DOMContentLoaded', async () => {
    if (Api.getToken()) {
        const check = await Api.post('auth_sw.php', 'check');
        if (check.success) {
            window.location.href = 'panel.html';
            return;
        }
        Api.limpiarSesion();
    }

    const msg = document.getElementById('msg');
    const mostrar = (texto, ok = false) => {
        msg.textContent = texto;
        msg.className = 'alert ' + (ok ? 'alert-ok' : 'alert-err');
    };

    document.getElementById('form-login').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await Api.post('auth_sw.php', 'login', {
            data: {
                email: document.getElementById('login-email').value,
                password: document.getElementById('login-pass').value,
            },
        });
        if (!r.success) return mostrar(r.msg);
        Api.guardarSesion(r.data);
        window.location.href = 'panel.html';
    });

    document.getElementById('form-registro').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await Api.post('auth_sw.php', 'register', {
            data: {
                dni: document.getElementById('reg-dni').value,
                telefono: document.getElementById('reg-telefono').value,
                nombre: document.getElementById('reg-nombre').value,
                apellidos: document.getElementById('reg-apellidos').value,
                direccion: document.getElementById('reg-direccion').value,
                email: document.getElementById('reg-email').value,
                password: document.getElementById('reg-pass').value,
            },
        });
        if (!r.success) return mostrar(r.msg);
        Api.guardarSesion(r.data);
        window.location.href = 'panel.html';
    });
});
