// =========================================================================
// ENRUTADOR DEL PANEL (SPA)
// Monta en panel.html el componente de vista y el controlador del rol del usuario,
// sin recargar la página al cambiar de panel.
// =========================================================================

/**
 * Decide qué panel mostrar. Cada rol ve el suyo; el administrador puede
 * además entrar a los de oficina y mecánico (?vista=...).
 */
function resolverVista(usuario) {
    const vistaUrl = new URLSearchParams(window.location.search).get('vista');
    if (usuario.rol === 'admin' && ['admin', 'oficina', 'mecanico'].includes(vistaUrl)) {
        return vistaUrl;
    }
    return usuario.rol;
}

/**
 * Inserta el HTML del componente en la página y arranca su controlador.
 */
function montarPanel(vista) {
    const componente = window.MotorFixComponents[vista];
    const controlador = window.MotorFixControllers[vista];

    document.title = componente.title;
    document.getElementById('rolUsuario').textContent = componente.roleLabel;

    const slot = document.getElementById('panelSlot');
    const modales = document.getElementById('modalsRoot');
    slot.innerHTML = componente.renderSlot();
    modales.innerHTML = componente.renderModals();

    ajustarAltoPanel(slot);
    inicializarTodasLasTabs(slot);
    enlazarModales(modales);
    // Selects, contraseñas, números, año, color y fecha/hora con el estilo de la aplicación
    // (antes que el controlador, para que sus asignaciones de value repinten los controles)
    inicializarControles(slot);
    inicializarControles(modales);

    // Marca el panel activo en el menú del administrador
    document.querySelectorAll('#accesosAdmin [data-vista]').forEach(b => b.classList.toggle('active', b.dataset.vista === vista));

    controlador();
}

document.addEventListener('DOMContentLoaded', () => {
    const usuario = obtenerUsuario();
    // Sin sesión no se puede estar en el panel
    if (!obtenerToken() || !usuario) {
        window.location.href = 'auth.html';
        return;
    }

    document.getElementById('nombreUsuario').textContent = usuario.username;

    // Menú desplegable de usuario
    const menu = document.getElementById('userMenu');
    document.getElementById('btnUserMenu').addEventListener('click', e => {
        e.stopPropagation();
        menu.classList.toggle('open');
    });
    document.addEventListener('click', e => {
        if (!menu.contains(e.target)) menu.classList.remove('open');
    });

    // Cerrar sesión: invalida el auth_key en el servidor y lo borra del navegador
    document.getElementById('btnLogout').addEventListener('click', async () => {
        await peticionSW('auth_sw.php', 'logout');
        limpiarSesion();
        window.location.href = 'auth.html';
    });

    // Accesos del administrador a los demás paneles (navegación sin recarga con la History API)
    if (usuario.rol === 'admin') {
        document.getElementById('accesosAdmin').classList.remove('hidden');
        document.querySelectorAll('#accesosAdmin [data-vista]').forEach(boton => {
            boton.addEventListener('click', () => {
                history.pushState(null, '', `panel.html?vista=${boton.dataset.vista}`);
                menu.classList.remove('open');
                montarPanel(boton.dataset.vista);
            });
        });
        window.addEventListener('popstate', () => montarPanel(resolverVista(usuario)));
    }

    // La tabla se adapta al alto de la pantalla también al redimensionar
    window.addEventListener('resize', () => ajustarAltoPanel(document.getElementById('panelSlot')));

    montarPanel(resolverVista(usuario));
});
