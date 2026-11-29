// =========================================================================
// VISTA DE CONTROLES: pestañas deslizantes y utilidades de formularios (MVC - VIEW)
// =========================================================================

// Nunca se envía un formulario de forma tradicional: todo va por fetch().
// Esto evita la recarga si el usuario pulsa Enter dentro de un formulario.
document.addEventListener('submit', e => e.preventDefault());

/**
 * Pestañas con carrusel: al pulsar una pestaña se desplaza el track a su sección.
 * La píldora azul (.tabs-N::before) se coloca con la variable CSS --tab-index.
 * El track mide N x 100 % del ancho, por eso se desplaza (100 / N) % por pestaña.
 *
 * Con cortina = true (pantalla de acceso) el cambio se anima en tres fases como en una
 * persiana: se pliega la sección actual, se desliza el carril y se despliega la nueva.
 * Devuelve { activar, cambiar, actual } para poder cambiar de pestaña desde fuera.
 */
const DURACION_CORTINA = 280; // ms, igual que la transición de alto de .auth-slider

function inicializarTabs(tabs, track, indiceInicial = 0, cortina = false) {
    const botones = tabs.querySelectorAll('.tab-btn');
    const slider = track.parentElement;
    const estado = { actual: indiceInicial, animando: false };

    // El alto del carrusel se ajusta a la sección visible (también cuando llegan datos nuevos)
    const ajustarAlto = () => {
        if (!estado.animando && !slider.classList.contains('dragging')) slider.style.height = track.children[estado.actual].offsetHeight + 'px';
    };
    const observador = new ResizeObserver(ajustarAlto);
    [...track.children].forEach(seccion => observador.observe(seccion));

    function activar(indice) {
        estado.actual = indice;
        ajustarAlto();
        tabs.style.setProperty('--tab-index', indice);
        track.style.transform = `translateX(-${indice * 100 / botones.length}%)`;
        botones.forEach((b, i) => b.classList.toggle('active', i === indice));
        // Solo la sección visible participa en la navegación con teclado
        [...track.children].forEach((s, i) => s.inert = i !== indice);
    }

    /** Cambio animado: plegar (si no lo está ya), deslizar y desplegar */
    function cambiar(indice, yaPlegado = false) {
        if (estado.animando || indice === estado.actual) return;
        if (!cortina) return activar(indice);
        estado.animando = true;
        slider.style.height = slider.offsetHeight + 'px';
        void slider.offsetHeight; // fuerza el reflow para que la transición a 0 se anime
        slider.style.height = '0px';
        setTimeout(() => {
            activar(indice);
            setTimeout(() => {
                estado.animando = false;
                ajustarAlto();
            }, 300); // deslizamiento horizontal del carril
        }, yaPlegado ? 0 : DURACION_CORTINA);
    }

    botones.forEach((boton, i) => boton.addEventListener('click', () => cambiar(i)));
    activar(indiceInicial);
    return { activar, cambiar, estado };
}

/**
 * Las secciones del panel ocupan el alto de la pantalla dejando un pequeño margen inferior.
 * Fija la variable CSS --slider-min-height (la usa .cliente-track > .card) y la tabla,
 * que es flexible, se estira hasta ese alto; si no caben las filas, hace scroll dentro.
 */
const MARGEN_INFERIOR = 20; // hueco libre al final de la pantalla (px)

function ajustarAltoPanel(slot) {
    const seccion = slot.querySelector('.cliente-track > .card');
    if (!seccion) return;
    const wrapper = seccion.closest('.auth-wrapper');
    const pieWrapper = parseFloat(getComputedStyle(wrapper).paddingBottom) + parseFloat(getComputedStyle(wrapper).borderBottomWidth);
    const alto = window.innerHeight - seccion.getBoundingClientRect().top - pieWrapper - MARGEN_INFERIOR;
    slot.style.setProperty('--slider-min-height', Math.max(alto, 260) + 'px');
}

/** Inicializa todas las pestañas que haya dentro de un contenedor */
function inicializarTodasLasTabs(raiz) {
    raiz.querySelectorAll('.tabs').forEach(tabs => {
        const track = tabs.parentElement.querySelector('.auth-track, .cliente-track');
        if (track) inicializarTabs(tabs, track);
    });
}

/**
 * Lee los campos de un formulario como objeto { name: valor }.
 * Los checkbox devuelven true/false.
 */
function leerFormulario(form) {
    const datos = {};
    form.querySelectorAll('[name]').forEach(campo => {
        datos[campo.name] = campo.type === 'checkbox' ? campo.checked : campo.value.trim();
    });
    return datos;
}

/** Rellena un formulario a partir de un objeto (para editar) */
function rellenarFormulario(form, datos) {
    form.reset();
    form.querySelectorAll('[name]').forEach(campo => {
        if (!(campo.name in datos)) return;
        const valor = datos[campo.name] ?? '';
        if (campo.type === 'checkbox') campo.checked = Boolean(Number(valor));
        else campo.value = valor; // los controles personalizados se repintan solos al asignar value
    });
}

/**
 * Comprueba los atributos HTML5 (required, type="email", min...) de cada campo.
 * Los que fallan se marcan en rojo y un aviso explica el primero; no se usan las
 * burbujas nativas porque los controles personalizados ocultan el campo real.
 */
function formularioValido(form) {
    const invalidos = [...form.querySelectorAll('input, select, textarea')].filter(c => !c.checkValidity());
    if (!invalidos.length) return true;
    marcarCampoInvalido(invalidos);
    const primero = invalidos[0];
    const etiqueta = form.querySelector(`label[for="${primero.id}"]`);
    mostrarToast((etiqueta ? etiqueta.textContent.trim() + ': ' : '') + primero.validationMessage, false);
    sacudir(form.closest('.auth-wrapper') || form);
    return false;
}

/** Rellena un <select> con opciones a partir de un array */
function rellenarSelect(select, elementos, valorFn, textoFn, textoVacio = null) {
    select.innerHTML = (textoVacio !== null ? `<option value="">${textoVacio}</option>` : '') +
        elementos.map(e => `<option value="${valorFn(e)}">${escapeHtml(textoFn(e))}</option>`).join('');
}

/** Escapa texto para insertarlo en HTML sin riesgo de inyección (XSS) */
function escapeHtml(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
