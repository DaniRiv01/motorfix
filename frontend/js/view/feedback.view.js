// =========================================================================
// VISTA DE MENSAJES, CARGA Y VENTANAS MODALES (MVC - VIEW)
// =========================================================================

const SVG_CERRAR = '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

// ------------------------------------------------------------------ Toasts

/**
 * Muestra una notificación flotante (toast) que desaparece sola.
 */
function mostrarToast(mensaje, ok = true) {
    const contenedor = document.getElementById('toastContainer');
    if (!contenedor) return;
    const icono = ok
        ? '<svg class="toast-icon" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>'
        : '<svg class="toast-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';

    const toast = document.createElement('div');
    toast.className = 'toast-card ' + (ok ? 'toast-success' : 'toast-error');
    toast.innerHTML = `
        ${icono}
        <div class="toast-content">
            <span class="toast-title">${ok ? 'Operación completada' : 'Atención'}</span>
            <span class="toast-message">${escapeHtml(mensaje)}</span>
        </div>
        <button type="button" class="toast-close-btn" aria-label="Cerrar">${SVG_CERRAR}</button>`;
    contenedor.appendChild(toast);

    const cerrar = () => {
        toast.classList.add('hiding');
        setTimeout(() => toast.remove(), 400);
    };
    toast.querySelector('.toast-close-btn').addEventListener('click', cerrar);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(cerrar, 3500);
}

/** Muestra el resultado de una petición { success, msg } */
function mostrarRespuesta(respuesta) {
    mostrarToast(respuesta.msg, respuesta.success);
}

// --------------------------------------------------------- Indicadores de carga

let peticionesActivas = 0;
let retardoLoader = null;

/**
 * Rueda de carga a pantalla completa mientras hay peticiones en curso.
 * Solo aparece si la petición tarda más de 120 ms, para que no parpadee en respuestas rápidas.
 */
function iniciarCargaGlobal() {
    if (++peticionesActivas > 1) return;
    clearTimeout(retardoLoader);
    retardoLoader = setTimeout(() => {
        let loader = document.getElementById('globalSpinnerOverlay');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'globalSpinnerOverlay';
            loader.className = 'global-loader-overlay';
            loader.innerHTML = `
                <div class="global-loader-card">
                    <span class="spinner-wheel" aria-hidden="true"></span>
                    <span class="global-loader-text">Cargando...</span>
                </div>`;
            document.body.appendChild(loader);
        }
        loader.classList.add('active');
    }, 120);
}

function finalizarCargaGlobal() {
    peticionesActivas = Math.max(0, peticionesActivas - 1);
    if (peticionesActivas) return;
    clearTimeout(retardoLoader);
    document.getElementById('globalSpinnerOverlay')?.classList.remove('active');
}

/** Filas "esqueleto" animadas mientras llega la primera página de una tabla */
function mostrarSkeletonTabla(tbody, columnas, filas = 5) {
    const anchos = ['72%', '58%', '84%', '48%', '66%', '78%', '54%', '62%'];
    let html = '';
    for (let f = 0; f < filas; f++) {
        html += '<tr class="skeleton-row">';
        for (let c = 0; c < columnas; c++) html += `<td><span class="skeleton-bone" style="width:${anchos[(f * 3 + c) % anchos.length]}"></span></td>`;
        html += '</tr>';
    }
    tbody.innerHTML = html;
}

/** Tarjetas de métricas esqueleto mientras se calculan los datos */
function mostrarSkeletonMetricas(contenedor, tarjetas) {
    contenedor.innerHTML = `
        <div class="metric-card">
            <span class="skeleton-bone skeleton-sub"></span>
            <span class="metric-value"><span class="skeleton-bone skeleton-kpi"></span></span>
            <span class="skeleton-bone skeleton-sub"></span>
        </div>`.repeat(tarjetas);
}

// ----------------------------------------------------------------- Modales

function abrirModal(id) {
    document.getElementById(id).classList.add('open');
}

function cerrarModal(id) {
    document.getElementById(id).classList.remove('open');
}

/**
 * Plantilla HTML de una ventana modal con el estilo de la aplicación.
 * Los botones con [data-cerrar-modal] la cierran (ver enlazarModales).
 */
function plantillaModal(id, titulo, contenido) {
    return `
        <div id="${id}" class="modal-overlay">
            <div class="auth-wrapper modal-glass" role="dialog" aria-modal="true">
                <div class="modal-header">
                    <h2 id="${id}Titulo">${titulo}</h2>
                    <button type="button" class="control-step-btn" data-cerrar-modal aria-label="Cerrar">${SVG_CERRAR}</button>
                </div>
                ${contenido}
            </div>
        </div>`;
}

/**
 * Cierra los modales al pulsar su botón de cerrar o fuera de la ventana.
 * Pulsar fuera usa mousedown para no cerrar si se arrastra una selección de texto hasta el fondo.
 */
function enlazarModales(raiz) {
    raiz.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('mousedown', e => { if (e.target === overlay) overlay.classList.remove('open'); });
        overlay.addEventListener('click', e => {
            if (e.target.closest('[data-cerrar-modal]')) overlay.classList.remove('open');
        });
    });
}

// Escape cierra la ventana abierta que esté por encima (la última del documento)
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || document.querySelector('.custom-select-control.open, .color-picker-control.open, .datetime-clock-control.open, .year-control.open')) return;
    const abiertos = document.querySelectorAll('.modal-overlay.open');
    if (abiertos.length) abiertos[abiertos.length - 1].classList.remove('open');
});

/**
 * Ventana de confirmación propia (sustituye a confirm()). Devuelve una promesa con true/false.
 * Escape, Cancelar o pulsar fuera responden false.
 */
function confirmar(mensaje, textoBoton = 'Confirmar', { titulo = 'Confirmar acción', detalle = '', peligro = true } = {}) {
    return new Promise(resolve => {
        const icono = peligro
            ? '<svg viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>'
            : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay confirm-modal-overlay';
        overlay.innerHTML = `
            <div class="auth-wrapper modal-glass confirm-modal-card" role="alertdialog" aria-modal="true">
                <div class="confirm-modal-top">
                    <div class="confirm-modal-icon ${peligro ? 'is-danger' : 'is-warning'}">${icono}</div>
                    <div class="confirm-modal-copy">
                        <h2>${escapeHtml(titulo)}</h2>
                        <p class="confirm-modal-message">${escapeHtml(mensaje)}</p>
                        ${detalle ? `<div class="confirm-modal-detail">${escapeHtml(detalle)}</div>` : ''}
                    </div>
                </div>
                <div class="actions-row confirm-modal-actions">
                    <button type="button" class="btn btn-secondary" data-respuesta="no">Cancelar</button>
                    <button type="button" class="btn ${peligro ? 'btn-danger' : ''}" data-respuesta="si">${escapeHtml(textoBoton)}</button>
                </div>
            </div>`;
        document.body.appendChild(overlay);
        requestAnimationFrame(() => overlay.classList.add('open'));

        const terminar = resultado => {
            document.removeEventListener('keydown', alPulsarTecla, true);
            overlay.classList.remove('open');
            setTimeout(() => overlay.remove(), 220);
            resolve(resultado);
        };
        const alPulsarTecla = e => {
            if (e.key === 'Escape') { e.stopPropagation(); terminar(false); }
        };
        document.addEventListener('keydown', alPulsarTecla, true);
        overlay.addEventListener('mousedown', e => { if (e.target === overlay) terminar(false); });
        overlay.querySelectorAll('[data-respuesta]').forEach(b => b.addEventListener('click', () => terminar(b.dataset.respuesta === 'si')));
        setTimeout(() => overlay.querySelector('[data-respuesta="si"]').focus(), 40);
    });
}

// ------------------------------------------------- Ficha de detalle de una fila

/**
 * Ventana con la ficha completa de un registro (se abre al pulsar una fila de tabla).
 * @param {object} cfg { titulo, subtitulo, badges: [html], campos: [{ etiqueta, valor | html, destacado, completo }],
 *                      acciones: [{ texto, clase, onClick }] }
 */
function mostrarDetalle({ titulo, subtitulo = 'Ficha completa', badges = [], campos = [], acciones = [] }) {
    let overlay = document.getElementById('modalDetalleFila');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'modalDetalleFila';
        overlay.className = 'modal-overlay row-detail-modal-overlay';
        overlay.innerHTML = `
            <div class="auth-wrapper modal-glass modal-glass-lg row-detail-modal-card" role="dialog" aria-modal="true">
                <div class="modal-header row-detail-modal-header">
                    <div class="row-detail-title-wrap">
                        <span class="row-detail-subtitle"></span>
                        <h2></h2>
                    </div>
                    <div class="row-detail-header-right">
                        <div class="row-detail-badges"></div>
                        <button type="button" class="control-step-btn" data-cerrar-modal aria-label="Cerrar detalle">${SVG_CERRAR}</button>
                    </div>
                </div>
                <div class="row-detail-modal-body"></div>
                <div class="actions-row row-detail-modal-actions"></div>
            </div>`;
        document.body.appendChild(overlay);
        enlazarModales(document.body);
    }

    overlay.querySelector('h2').textContent = titulo;
    overlay.querySelector('.row-detail-subtitle').textContent = subtitulo;
    overlay.querySelector('.row-detail-badges').innerHTML = badges.join('');
    overlay.querySelector('.row-detail-modal-body').innerHTML = `
        <div class="row-detail-grid">
            ${campos.map(c => `
                <div class="row-detail-item${c.destacado ? ' is-featured' : ''}${c.completo ? ' is-full' : ''}">
                    <span class="row-detail-item-label">${c.etiqueta}</span>
                    <div class="row-detail-item-value">${c.html ?? (c.valor !== undefined && c.valor !== null && String(c.valor).trim() !== '' ? escapeHtml(c.valor) : '-')}</div>
                </div>`).join('')}
        </div>`;

    const pie = overlay.querySelector('.row-detail-modal-actions');
    pie.innerHTML = '';
    acciones.forEach(a => {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = a.clase || 'btn';
        boton.textContent = a.texto;
        boton.addEventListener('click', () => { overlay.classList.remove('open'); a.onClick(); });
        pie.appendChild(boton);
    });
    pie.insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-secondary" data-cerrar-modal>Cerrar</button>');
    overlay.classList.add('open');
}

// -------------------------------------------------- Validación visual de campos

/** Contenedor visible de un campo (los controles personalizados ocultan el nativo) */
function controlVisual(campo) {
    return campo.closest('.custom-select-control, .color-picker-control, .password-control, .km-control, .year-control, .datetime-control') || campo;
}

/**
 * Marca en rojo, con un pulso de 1 segundo, los campos con error y pone el foco en el primero.
 * La marca desaparece en cuanto el usuario cambia el valor.
 */
function marcarCampoInvalido(campos) {
    const lista = Array.isArray(campos) ? campos : [campos];
    lista.forEach(campo => {
        const nodos = [campo, controlVisual(campo), campo.closest('.form-group')].filter(Boolean);
        nodos.forEach(n => {
            n.classList.remove('field-invalid-pulse');
            void n.offsetWidth; // reinicia la animación
            n.classList.add('field-invalid', 'field-invalid-pulse');
        });
        setTimeout(() => nodos.forEach(n => n.classList.remove('field-invalid-pulse')), 1000);

        if (!campo.dataset.limpiaError) {
            campo.dataset.limpiaError = '1';
            const limpiar = () => [campo, controlVisual(campo), campo.closest('.form-group')]
                .forEach(n => n && n.classList.remove('field-invalid', 'field-invalid-pulse'));
            campo.addEventListener('input', limpiar);
            campo.addEventListener('change', limpiar);
            alResetear(campo, limpiar);
        }
    });

    // El foco va al control que ve el usuario (no al nativo oculto)
    const primero = lista[0];
    if (!primero) return;
    const visual = controlVisual(primero);
    const destino = primero.classList.contains('native-select-hidden')
        ? visual.querySelector('input[readonly], .custom-select-trigger-text, .color-picker-trigger') || visual
        : primero;
    if (destino.focus) destino.focus({ preventScroll: true });
}

/** Sacude horizontalmente un elemento (credenciales incorrectas, formulario incompleto...) */
function sacudir(elemento) {
    elemento.classList.remove('form-shake');
    void elemento.offsetWidth;
    elemento.classList.add('form-shake');
    setTimeout(() => elemento.classList.remove('form-shake'), 450);
}
