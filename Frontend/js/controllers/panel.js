/**
 * Controlador principal del panel: valida el auth_key, configura el rol
 * e inicializa los datos de los módulos correspondientes.
 */
document.addEventListener('DOMContentLoaded', async () => {
    if (!Api.getToken()) {
        window.location.href = 'auth.html';
        return;
    }

    const check = await Api.post('auth_sw.php', 'check');
    if (!check.success) {
        Api.limpiarSesion();
        window.location.href = 'auth.html';
        return;
    }

    const usuario = check.data.usuario;
    localStorage.setItem('usuario', JSON.stringify(usuario));
    document.body.dataset.rol = usuario.rol;
    document.getElementById('info-usuario').textContent = `${usuario.nombre} (${usuario.rol})`;

    document.getElementById('btn-logout').addEventListener('click', async () => {
        await Api.post('auth_sw.php', 'logout');
        Api.limpiarSesion();
        window.location.href = 'auth.html';
    });

    // Pestaña inicial según el perfil
    const tabInicial = {
        admin: 't-resumen',
        oficina: 't-citas',
        mecanico: 't-taller',
        cliente: 't-vehiculos',
    }[usuario.rol] || 't-citas';
    document.getElementById(tabInicial).checked = true;

    // Inicializar controladores y cargar datos iniciales según el rol
    ClienteCtrl.init();
    VehiculoCtrl.init();
    CitaCtrl.init();
    TallerCtrl.init();
    FacturaCtrl.init();
    AdminCtrl.init();

    if (usuario.rol === 'admin') {
        await Promise.all([
            AdminCtrl.cargarMetricas(),
            AdminCtrl.cargarUsuarios(1),
            ClienteCtrl.cargar(1),
            ClienteCtrl.cargarSelect(),
            VehiculoCtrl.cargar(1),
            VehiculoCtrl.cargarSelect(),
            CitaCtrl.cargarMecanicos(),
            CitaCtrl.cargar(1),
            FacturaCtrl.cargarPendientes(),
            FacturaCtrl.cargar(1),
        ]);
    } else if (usuario.rol === 'oficina') {
        await Promise.all([
            ClienteCtrl.cargar(1),
            ClienteCtrl.cargarSelect(),
            VehiculoCtrl.cargar(1),
            VehiculoCtrl.cargarSelect(),
            CitaCtrl.cargarMecanicos(),
            CitaCtrl.cargar(1),
            FacturaCtrl.cargarPendientes(),
            FacturaCtrl.cargar(1),
        ]);
    } else if (usuario.rol === 'mecanico') {
        await TallerCtrl.cargar(1);
    } else if (usuario.rol === 'cliente') {
        await Promise.all([
            VehiculoCtrl.cargar(1),
            VehiculoCtrl.cargarSelect(),
            CitaCtrl.cargar(1),
            FacturaCtrl.cargar(1),
        ]);
    }
});
