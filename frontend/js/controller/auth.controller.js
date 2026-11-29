// =========================================================================
// CONTROLADOR DE LA VISTA DE ACCESO: login, registro y animación de cortina (MVC - CONTROLLER)
// =========================================================================

/** Textos de los enlaces informativos (contraseña olvidada, términos y privacidad) */
const TEXTOS_INFO_AUTH = {
    olvido: ['Recuperación de contraseña',
        'Por seguridad, el restablecimiento de credenciales lo gestiona la oficina del taller. Ponte en contacto con oficina@motorfix.es para solicitar una nueva contraseña temporal.'],
    terminos: ['Términos y condiciones de uso',
        'El acceso a MotorFix está destinado a la gestión de citas, vehículos, reparaciones y facturación del taller. Los datos introducidos deben ser veraces y de uso exclusivo para la prestación del servicio.'],
    privacidad: ['Política de privacidad',
        'MotorFix trata tus datos personales (identificación, contacto y matrícula) únicamente para gestionar tus citas y facturas. Las contraseñas se guardan cifradas con BCrypt y la sesión se protege con un token que caduca.']
};

document.addEventListener('DOMContentLoaded', () => {
    // Si ya hay sesión abierta no tiene sentido volver a identificarse
    if (obtenerToken()) {
        window.location.href = 'panel.html';
        return;
    }

    // ?registro en la URL abre directamente la pestaña de alta
    const verRegistro = new URLSearchParams(window.location.search).has('registro');
    const pestanas = inicializarTabs(document.getElementById('tabsAuth'), document.getElementById('trackAuth'), verRegistro ? 1 : 0, true);
    inicializarTirador(pestanas);
    inicializarControles(document);
    inicializarInfoAuth();

    const formLogin = document.getElementById('formLogin');
    const formRegistro = document.getElementById('formRegistro');

    document.getElementById('btnLogin').addEventListener('click', () => login(formLogin));
    document.getElementById('btnRegistro').addEventListener('click', () => registro(formRegistro));

    // Enter en el formulario equivale a pulsar su botón
    formLogin.addEventListener('keydown', e => { if (e.key === 'Enter') login(formLogin); });
    formRegistro.addEventListener('keydown', e => { if (e.key === 'Enter') registro(formRegistro); });
});

/**
 * Tirador inferior de la tarjeta: al arrastrarlo hacia arriba se pliega el formulario
 * como una persiana. Si se pliega del todo se abre el otro; si no, rebota a su sitio.
 */
function inicializarTirador({ cambiar, estado }) {
    const tirador = document.getElementById('barraTirador');
    const slider = document.querySelector('.auth-slider');
    let arrastrando = false, inicioY = 0, altoInicial = 0, altoActual = 0;

    function empezar(y) {
        if (estado.animando) return;
        arrastrando = true;
        inicioY = y;
        altoInicial = altoActual = slider.offsetHeight;
        slider.classList.add('dragging'); // sin transición mientras se arrastra
    }

    function mover(y) {
        if (!arrastrando) return;
        altoActual = Math.max(0, Math.min(altoInicial, altoInicial + y - inicioY));
        slider.style.height = altoActual + 'px';
    }

    function soltar() {
        if (!arrastrando) return;
        arrastrando = false;
        slider.classList.remove('dragging');
        if (altoActual <= 8) cambiar(estado.actual === 0 ? 1 : 0, true);
        else slider.style.height = altoInicial + 'px';
    }

    tirador.addEventListener('mousedown', e => { e.preventDefault(); empezar(e.clientY); });
    window.addEventListener('mousemove', e => mover(e.clientY));
    window.addEventListener('mouseup', soltar);
    tirador.addEventListener('touchstart', e => empezar(e.touches[0].clientY), { passive: true });
    window.addEventListener('touchmove', e => { if (arrastrando) mover(e.touches[0].clientY); }, { passive: true });
    window.addEventListener('touchend', soltar);
}

/** Los enlaces .auth-link[data-info] abren una ventana con su texto */
function inicializarInfoAuth() {
    document.body.insertAdjacentHTML('beforeend', plantillaModal('modalInfoAuth', 'Información', `
        <p id="textoInfoAuth" class="auth-info-modal-text"></p>
        <div class="actions-row"><button type="button" class="btn" data-cerrar-modal>Entendido</button></div>`));
    enlazarModales(document.body);
    document.querySelectorAll('.auth-link[data-info]').forEach(enlace => enlace.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation(); // dentro de la etiqueta del checkbox no debe marcarlo
        const [titulo, texto] = TEXTOS_INFO_AUTH[enlace.dataset.info];
        document.getElementById('modalInfoAuthTitulo').textContent = titulo;
        document.getElementById('textoInfoAuth').textContent = texto;
        abrirModal('modalInfoAuth');
    }));
}

/**
 * Envía email y contraseña a auth_sw.php y, si son correctos, guarda el auth_key y entra al panel.
 */
async function login(form) {
    if (!formularioValido(form)) return;
    const datos = leerFormulario(form);

    const respuesta = await peticionSW('auth_sw.php', 'login', { email: datos.email, password: datos.password });
    if (!respuesta.success) {
        mostrarRespuesta(respuesta);
        // Credenciales rechazadas: se marcan los dos campos y se sacude la tarjeta
        marcarCampoInvalido([form.elements.email, form.elements.password]);
        sacudir(form.closest('.auth-wrapper'));
        return;
    }
    guardarSesion(respuesta.data, document.getElementById('loginRecordar').checked);
    window.location.href = 'panel.html';
}

/**
 * Alta pública de cliente. El servicio devuelve la sesión ya iniciada.
 */
async function registro(form) {
    if (!formularioValido(form)) return;
    const datos = leerFormulario(form);

    const error = validarDatosCliente(datos);
    if (error) {
        mostrarToast(error, false);
        sacudir(form.closest('.auth-wrapper'));
        return;
    }

    const respuesta = await peticionSW('auth_sw.php', 'registro', datos);
    if (!respuesta.success) {
        mostrarRespuesta(respuesta);
        sacudir(form.closest('.auth-wrapper'));
        return;
    }
    guardarSesion(respuesta.data, false);
    window.location.href = 'panel.html';
}
