// =========================================================================
// VISTA DE CONTROLES PERSONALIZADOS (MVC - VIEW)
// Sustituyen visualmente a los controles nativos sin cambiar el formulario:
// el <input>/<select> original sigue existiendo (oculto) y es el que se lee y se envía.
//   - Contraseñas con botón de mostrar/ocultar
//   - Selects desplegables con el estilo de la aplicación
//   - Campos numéricos con botones - / + (pulsación mantenida con aceleración)
//   - Selector de año en ruleta
//   - Selector de color: paleta de carrocería + lienzo HSV
//   - Selector de fecha y hora: calendario + reloj analógico arrastrable
// =========================================================================

const SVG_FLECHA_ABAJO = '<svg viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"></polyline></svg>';
const SVG_FLECHA_IZQ = '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>';
const SVG_FLECHA_DER = '<svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>';

/** Inicializa todos los controles personalizados que haya dentro de un contenedor */
function inicializarControles(raiz = document) {
    inicializarPasswords(raiz);
    inicializarSelectorAnio(raiz);
    inicializarControlesNumericos(raiz);
    inicializarCustomSelects(raiz);
    inicializarSelectorColores(raiz);
    inicializarSelectorFechaHora(raiz);
}

// ------------------------------------------------- Desplegables flotantes

/** Todos los elementos que se abren con la clase .open y se cierran al pulsar fuera */
const DESPLEGABLES = ['.custom-select-control', '.color-picker-control', '.datetime-clock-control', '.year-control',
    '.table-filter-menu', '.table-actions-dropdown', '.material-cell-wrapper'];

/** Cierra los desplegables abiertos salvo el indicado (y los que lo contienen) */
function cerrarDesplegables(excepto = null) {
    document.querySelectorAll(DESPLEGABLES.map(s => s + '.open').join(',')).forEach(el => {
        if (excepto && el.contains(excepto)) return;
        el.classList.remove('open', 'open-up');
    });
    sincronizarDesborde();
}

/**
 * El carrusel de pestañas recorta lo que sobresale (overflow: hidden). Mientras hay un
 * desplegable abierto dentro, se le permite desbordar en vertical para que no se corte.
 */
function sincronizarDesborde() {
    document.querySelectorAll('.auth-slider').forEach(slider => {
        slider.classList.toggle('select-open', Boolean(slider.querySelector('.custom-select-control.open, .year-control.open')));
        slider.classList.toggle('filter-open', Boolean(slider.querySelector('.table-filter-menu.open')));
    });
}

/** Paneles flotantes de los controles de formulario */
const PANELES = '.custom-select-dropdown, .color-picker-popover, .datetime-dropdown';

/** Abre o cierra un desplegable dejando cerrados todos los demás */
function alternarDesplegable(control) {
    const abriendo = !control.classList.contains('open');
    cerrarDesplegables(abriendo ? control : null);
    control.classList.toggle('open', abriendo);
    if (abriendo) orientarPanel(control);
    sincronizarDesborde();
    return abriendo;
}

/** Si el panel no cabe por debajo del control (final de un modal), se abre hacia arriba */
function orientarPanel(control) {
    const panel = control.querySelector(':scope > ' + PANELES.split(', ').join(', :scope > '));
    if (!panel) return;
    const caja = control.getBoundingClientRect();
    const alto = panel.offsetHeight + 12;
    control.classList.toggle('open-up', caja.bottom + alto > window.innerHeight && caja.top - alto > 0);
}

document.addEventListener('mousedown', e => {
    if (e.target.closest?.('.material-popover-flotante')) return; // globo de materiales (está en el <body>)
    document.querySelectorAll(DESPLEGABLES.map(s => s + '.open').join(',')).forEach(el => {
        if (!el.contains(e.target)) el.classList.remove('open', 'open-up');
    });
    sincronizarDesborde();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarDesplegables(); });

/**
 * Redefine la propiedad .value de un control para que, cuando el controlador haga
 * campo.value = '...', el control visual se actualice solo.
 */
function interceptarValor(campo, prototipo, alCambiar) {
    const nativo = Object.getOwnPropertyDescriptor(prototipo, 'value');
    Object.defineProperty(campo, 'value', {
        configurable: true,
        get() { return nativo.get.call(this); },
        set(valor) { nativo.set.call(this, valor); alCambiar(valor); }
    });
    // Para escribir sin volver a disparar alCambiar
    return valor => nativo.set.call(campo, valor);
}

/** Notifica un cambio de valor como si lo hubiera hecho el usuario */
function dispararCambio(campo) {
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Tras form.reset() el navegador restaura los valores un instante después */
function alResetear(campo, funcion) {
    if (campo.form) campo.form.addEventListener('reset', () => setTimeout(funcion, 0));
}

/** Envuelve un control nativo en un contenedor y lo oculta (sigue en el formulario) */
function envolverControl(campo, clase) {
    const wrapper = document.createElement('div');
    wrapper.className = clase;
    campo.parentNode.insertBefore(wrapper, campo);
    campo.classList.add('native-select-hidden');
    campo.tabIndex = -1;
    wrapper.appendChild(campo);
    return wrapper;
}

function crearBoton(clase, html, etiqueta = '') {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = clase;
    boton.innerHTML = html;
    if (etiqueta) boton.setAttribute('aria-label', etiqueta);
    return boton;
}

// ------------------------------------------------------------ Contraseñas

function inicializarPasswords(raiz) {
    raiz.querySelectorAll('input[type="password"]:not([data-ui])').forEach(input => {
        input.dataset.ui = '1';
        const wrapper = document.createElement('div');
        wrapper.className = 'password-control';
        input.parentNode.insertBefore(wrapper, input);
        const boton = crearBoton('control-step-btn password-toggle-btn', `
            <svg class="icon-eye" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            <svg class="icon-eye-off" viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`,
            'Mostrar u ocultar contraseña');
        boton.tabIndex = -1;
        wrapper.append(input, boton);

        // El ojo solo aparece cuando hay texto; si se vacía, se vuelve a ocultar
        const sincronizar = () => {
            wrapper.classList.toggle('has-value', input.value.length > 0);
            if (!input.value) { input.type = 'password'; wrapper.classList.remove('showing'); }
        };
        input.addEventListener('input', sincronizar);
        alResetear(input, sincronizar);
        boton.addEventListener('click', () => {
            if (!input.value) return;
            const mostrar = input.type === 'password';
            input.type = mostrar ? 'text' : 'password';
            wrapper.classList.toggle('showing', mostrar);
            input.focus();
        });
        sincronizar();
    });
}

// ---------------------------------------------------------------- Selects

function inicializarCustomSelects(raiz) {
    raiz.querySelectorAll('select:not([data-ui])').forEach(select => {
        select.dataset.ui = '1';
        const wrapper = envolverControl(select, 'custom-select-control');
        const texto = document.createElement('span');
        texto.className = 'custom-select-trigger-text';
        const flecha = crearBoton('control-step-btn', SVG_FLECHA_ABAJO, 'Desplegar opciones');
        flecha.tabIndex = -1;
        const dropdown = document.createElement('div');
        dropdown.className = 'custom-select-dropdown';
        const lista = document.createElement('div');
        lista.className = 'custom-select-list';
        dropdown.appendChild(lista);
        wrapper.append(texto, flecha, dropdown);

        // Repinta el texto visible y la lista de opciones a partir del <select> real
        const sincronizar = () => {
            const opcion = select.options[select.selectedIndex];
            texto.textContent = opcion ? opcion.textContent : 'Seleccionar...';
            wrapper.classList.toggle('is-disabled', select.disabled);
            lista.innerHTML = '';
            [...select.options].forEach((opt, i) => {
                if (opt.hidden) return;
                const boton = crearBoton('custom-select-option' + (i === select.selectedIndex ? ' selected' : ''), '');
                boton.textContent = opt.textContent;
                boton.addEventListener('click', e => {
                    e.stopPropagation();
                    select.selectedIndex = i;
                    cerrarDesplegables();
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                });
                lista.appendChild(boton);
            });
        };

        interceptarValor(select, HTMLSelectElement.prototype, sincronizar);
        const indiceNativo = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
        Object.defineProperty(select, 'selectedIndex', {
            configurable: true,
            get() { return indiceNativo.get.call(this); },
            set(i) { indiceNativo.set.call(this, i); sincronizar(); }
        });
        // Opciones añadidas por código (rellenarSelect), disabled, hidden...
        new MutationObserver(sincronizar).observe(select, { childList: true, subtree: true, attributes: true });
        select.addEventListener('change', sincronizar);
        alResetear(select, sincronizar);

        wrapper.addEventListener('click', e => {
            if (select.disabled || e.target.closest('.custom-select-dropdown')) return;
            e.stopPropagation();
            if (alternarDesplegable(wrapper)) lista.querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
        });
        sincronizar();
    });
}

// -------------------------------------------------------- Campos numéricos

/**
 * Añade botones - / + a los <input type="number">. Mantener pulsado repite el paso
 * y lo acelera: x1 los dos primeros segundos, x2 hasta los cinco y x4 después.
 * El paso es data-paso o, si no hay, el step del campo (step también limita lo que valida HTML5).
 */
function inicializarControlesNumericos(raiz) {
    raiz.querySelectorAll('input[type="number"]:not([data-ui])').forEach(input => {
        input.dataset.ui = '1';
        const wrapper = document.createElement('div');
        wrapper.className = 'km-control';
        input.parentNode.insertBefore(wrapper, input);
        const bajar = crearBoton('control-step-btn', '<svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line></svg>', 'Decrementar valor');
        const subir = crearBoton('control-step-btn', '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>', 'Incrementar valor');
        wrapper.append(bajar, input, subir);

        function ajustar(direccion, msPulsado = 0) {
            const paso = parseFloat(input.dataset.paso || input.step) || 1;
            const factor = msPulsado >= 5000 ? 4 : msPulsado >= 2000 ? 2 : 1;
            const min = input.min !== '' ? parseFloat(input.min) : -Infinity;
            const max = input.max !== '' ? parseFloat(input.max) : Infinity;
            const decimales = (String(input.step).split('.')[1] || '').length;
            let valor = parseFloat(input.value);
            valor = Number.isNaN(valor) ? (Number.isFinite(min) ? min : 0) : valor + direccion * paso * factor;
            valor = Math.min(max, Math.max(min, valor));
            input.value = valor.toFixed(decimales);
            dispararCambio(input);
        }

        [[bajar, -1], [subir, 1]].forEach(([boton, direccion]) => {
            let inicio, retardo, repeticion;
            const parar = () => { clearTimeout(retardo); clearInterval(repeticion); };
            const empezar = e => {
                if (e.type === 'mousedown' && e.button !== 0) return;
                e.preventDefault();
                parar();
                inicio = performance.now();
                ajustar(direccion);
                retardo = setTimeout(() => {
                    repeticion = setInterval(() => ajustar(direccion, performance.now() - inicio), 135);
                }, 320);
            };
            boton.addEventListener('mousedown', empezar);
            boton.addEventListener('touchstart', empezar, { passive: false });
            ['mouseup', 'mouseleave', 'touchend', 'touchcancel'].forEach(ev => boton.addEventListener(ev, parar));
            window.addEventListener('mouseup', parar);
            boton.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ajustar(direccion); }
            });
        });
    });
}

// ------------------------------------------------------------------- Año

const ALTO_RULETA = 220; // px, alto de .year-control.open .year-dropdown

/**
 * <input data-year-picker min max>: desplegable en ruleta con los años (se puede
 * arrastrar con inercia). El campo sigue admitiendo escribir el año a mano.
 */
function inicializarSelectorAnio(raiz) {
    raiz.querySelectorAll('input[data-year-picker]:not([data-ui])').forEach(input => {
        input.dataset.ui = '1';
        const min = parseInt(input.dataset.min, 10) || 1950;
        const max = parseInt(input.dataset.max, 10) || new Date().getFullYear() + 1;

        const wrapper = document.createElement('div');
        wrapper.className = 'year-control';
        input.parentNode.insertBefore(wrapper, input);
        const boton = crearBoton('control-step-btn', '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>', 'Seleccionar año');
        const dropdown = document.createElement('div');
        dropdown.className = 'year-dropdown';
        const lista = document.createElement('div');
        lista.className = 'year-list';
        dropdown.appendChild(lista);
        wrapper.append(input, boton, dropdown);

        for (let anio = max; anio >= min; anio--) {
            const opcion = crearBoton('year-option', String(anio));
            opcion.dataset.year = anio;
            lista.appendChild(opcion);
        }
        const marcar = () => lista.querySelectorAll('.year-option').forEach(o => o.classList.toggle('selected', o.dataset.year === input.value));
        input.addEventListener('input', marcar);
        interceptarValor(input, HTMLInputElement.prototype, marcar);
        alResetear(input, marcar);

        boton.addEventListener('click', e => {
            e.stopPropagation();
            if (alternarDesplegable(wrapper)) {
                marcar();
                const elegido = lista.querySelector('.selected') || lista.querySelector(`[data-year="${new Date().getFullYear()}"]`);
                // La ruleta se abre animando su alto hasta ALTO_RULETA: se centra con el alto final
                if (elegido) lista.scrollTop = elegido.offsetTop - ALTO_RULETA / 2 + elegido.offsetHeight / 2;
            }
        });

        // Arrastre con inercia: al soltar sigue girando y frena poco a poco
        let arrastrando = false, huboArrastre = false, ultimoY = 0, velocidad = 0, frame = null;
        lista.addEventListener('mousedown', e => {
            cancelAnimationFrame(frame);
            arrastrando = true; huboArrastre = false; ultimoY = e.clientY; velocidad = 0;
            lista.classList.add('dragging-years');
        });
        window.addEventListener('mousemove', e => {
            if (!arrastrando) return;
            const dy = e.clientY - ultimoY;
            if (Math.abs(dy) > 2) huboArrastre = true;
            lista.scrollTop -= dy;
            velocidad = -dy;
            ultimoY = e.clientY;
        });
        window.addEventListener('mouseup', () => {
            if (!arrastrando) return;
            arrastrando = false;
            lista.classList.remove('dragging-years');
            const paso = () => {
                lista.scrollTop += velocidad;
                velocidad *= 0.94;
                if (Math.abs(velocidad) > 0.5) frame = requestAnimationFrame(paso);
            };
            frame = requestAnimationFrame(paso);
        });
        lista.addEventListener('click', e => {
            const opcion = e.target.closest('.year-option');
            if (!opcion || huboArrastre) return;
            input.value = opcion.dataset.year;
            dispararCambio(input);
            cerrarDesplegables();
        });
    });
}

// ----------------------------------------------------------------- Color

const PALETA_COLORES_VEHICULO = [
    { hex: '#FFFFFF', nombre: 'Blanco Puro' }, { hex: '#E2E8F0', nombre: 'Blanco Perlado' },
    { hex: '#CBD5E1', nombre: 'Plata Metalizado' }, { hex: '#94A3B8', nombre: 'Gris Titanio' },
    { hex: '#64748B', nombre: 'Gris Delfín' }, { hex: '#475569', nombre: 'Gris Mate' },
    { hex: '#18181B', nombre: 'Negro Zafiro' }, { hex: '#DC2626', nombre: 'Rojo Emoción' },
    { hex: '#991B1B', nombre: 'Granate Crystal' }, { hex: '#EA580C', nombre: 'Naranja Valencia' },
    { hex: '#EAB308', nombre: 'Amarillo Sirius' }, { hex: '#16A34A', nombre: 'Verde Racing' },
    { hex: '#0284C7', nombre: 'Azul Celeste' }, { hex: '#2563EB', nombre: 'Azul Eléctrico' },
    { hex: '#1E3A8A', nombre: 'Azul Marino' }, { hex: '#A16207', nombre: 'Bronce Fuego' },
    { hex: '#78350F', nombre: 'Marrón Chestnut' }, { hex: '#D6C7B2', nombre: 'Beige Arena' }
];
const COLORES_CLAROS = ['#FFFFFF', '#E2E8F0', '#CBD5E1', '#EAB308', '#D6C7B2'];

/** Normaliza cualquier código (#abc, abcdef, #ABCDEF) a #RRGGBB */
function normalizarHex(valor) {
    const v = String(valor || '').trim().toUpperCase();
    if (/^#[0-9A-F]{6}$/.test(v)) return v;
    if (/^[0-9A-F]{6}$/.test(v)) return '#' + v;
    if (/^#[0-9A-F]{3}$/.test(v)) return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    return '#FFFFFF';
}

function nombreColor(hex) {
    const color = PALETA_COLORES_VEHICULO.find(c => c.hex === normalizarHex(hex));
    return color ? color.nombre : 'Personalizado';
}

/** #RRGGBB -> { h: 0-360, s: 0-1, v: 0-1 } */
function hexAHsv(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(normalizarHex(hex).slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    let h = 0;
    if (d) {
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6;
    }
    return { h: Math.round(h * 360), s: max ? d / max : 0, v: max };
}

/** { h, s, v } -> #RRGGBB */
function hsvAHex(h, s, v) {
    const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
        : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return '#' + [r, g, b].map(n => Math.round((n + m) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 * <input data-color-picker>: muestra el color elegido y abre un globo con dos vistas:
 * la paleta de los colores de carrocería más comunes y un lienzo HSV para cualquier otro.
 */
function inicializarSelectorColores(raiz) {
    raiz.querySelectorAll('input[data-color-picker]:not([data-ui])').forEach(input => {
        input.dataset.ui = '1';
        const wrapper = envolverControl(input, 'color-picker-control');
        wrapper.insertAdjacentHTML('beforeend', `
            <div class="color-picker-trigger">
                <span class="color-picker-swatch-preview"></span>
                <div class="color-picker-trigger-texts"><span class="color-picker-hex-text"></span><small class="color-picker-name-text"></small></div>
            </div>
            <button type="button" class="control-step-btn" tabindex="-1" aria-label="Abrir paleta de colores">${SVG_FLECHA_ABAJO}</button>
            <div class="color-picker-popover">
                <div class="color-picker-palette-view">
                    <div class="color-picker-section-title">Colores más comunes</div>
                    <div class="color-picker-swatches-grid">
                        ${PALETA_COLORES_VEHICULO.map(c => `
                            <button type="button" class="color-picker-swatch-btn${COLORES_CLAROS.includes(c.hex) ? ' light-swatch' : ''}" data-hex="${c.hex}" title="${c.nombre} (${c.hex})" style="background-color:${c.hex}">
                                <span class="color-picker-swatch-check"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg></span>
                            </button>`).join('')}
                    </div>
                    <button type="button" class="color-picker-more-btn"><span class="color-picker-rainbow-dot"></span><span>Más colores (esquema completo)...</span></button>
                </div>
                <div class="color-picker-canvas-view hidden">
                    <div class="color-picker-canvas-header">
                        <button type="button" class="color-picker-back-btn">${SVG_FLECHA_IZQ}<span>Paleta común</span></button>
                        <span class="color-picker-section-title">Lienzo de color</span>
                    </div>
                    <div class="color-picker-sv-wrap"><canvas class="color-picker-sv-canvas" width="236" height="136"></canvas><span class="color-picker-sv-cursor"></span></div>
                    <div class="color-picker-hue-row"><input type="range" class="color-picker-hue-slider" min="0" max="360" value="0"></div>
                    <div class="color-picker-canvas-footer">
                        <span class="color-picker-live-sample"></span>
                        <input type="text" class="color-picker-hex-input" maxlength="7" placeholder="#FFFFFF">
                        <button type="button" class="btn btn-sm color-picker-apply-btn">Listo</button>
                    </div>
                </div>
            </div>`);

        const $ = selector => wrapper.querySelector(selector);
        const vistaPaleta = $('.color-picker-palette-view'), vistaLienzo = $('.color-picker-canvas-view');
        const lienzo = $('.color-picker-sv-canvas'), cursor = $('.color-picker-sv-cursor');
        const barraTono = $('.color-picker-hue-slider'), campoHex = $('.color-picker-hex-input');
        let hsv = { h: 0, s: 0, v: 1 };

        const escribir = interceptarValor(input, HTMLInputElement.prototype, valor => {
            escribir(normalizarHex(valor));
            sincronizar();
        });

        function dibujarLienzo() {
            const ctx = lienzo.getContext('2d'), w = lienzo.width, h = lienzo.height;
            ctx.fillStyle = `hsl(${hsv.h}, 100%, 50%)`;
            ctx.fillRect(0, 0, w, h);
            const blanco = ctx.createLinearGradient(0, 0, w, 0);
            blanco.addColorStop(0, 'rgba(255,255,255,1)');
            blanco.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = blanco;
            ctx.fillRect(0, 0, w, h);
            const negro = ctx.createLinearGradient(0, 0, 0, h);
            negro.addColorStop(0, 'rgba(0,0,0,0)');
            negro.addColorStop(1, 'rgba(0,0,0,1)');
            ctx.fillStyle = negro;
            ctx.fillRect(0, 0, w, h);
            cursor.style.left = `${Math.round(hsv.s * 100)}%`;
            cursor.style.top = `${Math.round((1 - hsv.v) * 100)}%`;
        }

        /** desdeLienzo: el HSV ya está actualizado y no hay que recalcularlo desde el HEX */
        function sincronizar(desdeLienzo = false) {
            const hex = normalizarHex(input.value);
            $('.color-picker-swatch-preview').style.backgroundColor = hex;
            $('.color-picker-live-sample').style.backgroundColor = hex;
            $('.color-picker-hex-text').textContent = hex;
            $('.color-picker-name-text').textContent = nombreColor(hex);
            if (document.activeElement !== campoHex) campoHex.value = hex;
            if (!desdeLienzo) { hsv = hexAHsv(hex); barraTono.value = hsv.h; }
            dibujarLienzo();
            wrapper.querySelectorAll('.color-picker-swatch-btn').forEach(b => b.classList.toggle('selected', b.dataset.hex === hex));
        }

        function aplicar(hex, desdeLienzo = false) {
            escribir(hex);
            sincronizar(desdeLienzo);
            dispararCambio(input);
        }

        $('.color-picker-swatches-grid').addEventListener('click', e => {
            const muestra = e.target.closest('.color-picker-swatch-btn');
            if (!muestra) return;
            aplicar(muestra.dataset.hex);
            cerrarDesplegables();
        });
        $('.color-picker-more-btn').addEventListener('click', () => {
            vistaPaleta.classList.add('hidden');
            vistaLienzo.classList.remove('hidden');
            sincronizar();
        });
        $('.color-picker-back-btn').addEventListener('click', () => {
            vistaLienzo.classList.add('hidden');
            vistaPaleta.classList.remove('hidden');
        });
        $('.color-picker-apply-btn').addEventListener('click', () => cerrarDesplegables());

        // Lienzo: eje X = saturación, eje Y = brillo
        let arrastrando = false;
        const moverEnLienzo = e => {
            const r = lienzo.getBoundingClientRect();
            hsv.s = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
            hsv.v = 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
            aplicar(hsvAHex(hsv.h, hsv.s, hsv.v), true);
        };
        $('.color-picker-sv-wrap').addEventListener('mousedown', e => { arrastrando = true; moverEnLienzo(e); });
        window.addEventListener('mousemove', e => { if (arrastrando) moverEnLienzo(e); });
        window.addEventListener('mouseup', () => arrastrando = false);

        barraTono.addEventListener('input', e => {
            e.stopPropagation();
            hsv.h = parseInt(barraTono.value, 10) || 0;
            aplicar(hsvAHex(hsv.h, hsv.s, hsv.v), true);
        });
        campoHex.addEventListener('input', e => {
            e.stopPropagation();
            const v = campoHex.value.trim().toUpperCase();
            const hex = v.startsWith('#') ? v : '#' + v;
            if (/^#[0-9A-F]{6}$/.test(hex)) aplicar(hex);
        });
        campoHex.addEventListener('blur', () => sincronizar());

        wrapper.addEventListener('click', e => {
            if (e.target.closest('.color-picker-popover')) return;
            if (alternarDesplegable(wrapper)) {
                vistaLienzo.classList.add('hidden');
                vistaPaleta.classList.remove('hidden');
                sincronizar();
            }
        });
        // Tras reset se vuelve al valor por defecto, salvo que rellenarFormulario ya haya puesto otro
        alResetear(input, () => { escribir(normalizarHex(input.value)); sincronizar(); });
        escribir(normalizarHex(input.value));
        sincronizar();
    });
}

// --------------------------------------------------------- Fecha y hora

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const dosCifras = n => String(n).padStart(2, '0');

/**
 * <input data-datetime-picker> (valor "AAAA-MM-DD HH:MM:SS"): se muestra legible
 * ("dd/mm/aaaa · hh:mm") y abre un desplegable con calendario mensual y un reloj
 * analógico cuyas agujas se arrastran como un reloj de verdad (al pasar de medianoche
 * cambia el día). Sin data-allow-past no se pueden elegir días anteriores a hoy.
 */
function inicializarSelectorFechaHora(raiz) {
    raiz.querySelectorAll('input[data-datetime-picker]:not([data-ui])').forEach(input => {
        input.dataset.ui = '1';
        const permitePasado = input.hasAttribute('data-allow-past');
        const wrapper = envolverControl(input, 'datetime-control datetime-clock-control');

        let marcas = '';
        for (let i = 1; i <= 12; i++) {
            const ang = (i * 30 - 90) * Math.PI / 180;
            const p = r => [(100 + r * Math.cos(ang)).toFixed(1), (100 + r * Math.sin(ang)).toFixed(1)];
            const [x1, y1] = p(84), [x2, y2] = p(90), [xn, yn] = p(70);
            marcas += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="dt-clock-tick-major"></line>
                       <text x="${xn}" y="${(parseFloat(yn) + 4).toFixed(1)}" class="dt-clock-number">${i}</text>`;
        }

        wrapper.insertAdjacentHTML('beforeend', `
            <input type="text" readonly placeholder="${input.placeholder || 'Seleccione fecha y hora'}">
            <button type="button" class="control-step-btn" aria-label="Abrir calendario y reloj">
                <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><circle cx="16.5" cy="16.5" r="3.5"></circle><polyline points="16.5 14.8 16.5 16.5 17.7 17.3"></polyline></svg>
            </button>
            <div class="datetime-dropdown datetime-clock-dropdown">
                <div class="dt-clock-layout">
                    <div class="dt-clock-cal-col">
                        <div class="calendar-header">
                            <button type="button" class="control-step-btn" data-mes="-1" aria-label="Mes anterior">${SVG_FLECHA_IZQ}</button>
                            <span class="calendar-title"></span>
                            <button type="button" class="control-step-btn" data-mes="1" aria-label="Mes siguiente">${SVG_FLECHA_DER}</button>
                        </div>
                        <div class="calendar-weekdays"><span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
                        <div class="calendar-days"></div>
                    </div>
                    <div class="dt-clock-watch-col">
                        <div class="dt-clock-watch-header"><span>Hora del Taller</span><small>Mueva las agujas o escriba</small></div>
                        <div class="dt-analog-clock-wrap">
                            <svg class="dt-analog-clock-svg" viewBox="0 0 200 200">
                                <circle cx="100" cy="100" r="92" class="dt-clock-face"></circle>
                                ${marcas}
                                <g class="dt-clock-hand-group dt-clock-hour-group" data-hand="hour">
                                    <line x1="100" y1="100" x2="100" y2="52" class="dt-clock-hand dt-clock-hand-hour"></line>
                                    <circle cx="100" cy="52" r="8" class="dt-clock-hand-knob dt-clock-knob-hour"></circle>
                                </g>
                                <g class="dt-clock-hand-group dt-clock-minute-group" data-hand="minute">
                                    <line x1="100" y1="100" x2="100" y2="34" class="dt-clock-hand dt-clock-hand-minute"></line>
                                    <circle cx="100" cy="34" r="7" class="dt-clock-hand-knob dt-clock-knob-minute"></circle>
                                </g>
                                <circle cx="100" cy="100" r="5.5" class="dt-clock-center-pin"></circle>
                            </svg>
                        </div>
                        <div class="dt-clock-digital-row">
                            <input type="number" class="dt-clock-num-input" data-ui="1" data-parte="hora" min="0" max="23">
                            <span class="dt-clock-colon">:</span>
                            <input type="number" class="dt-clock-num-input" data-ui="1" data-parte="minuto" min="0" max="59">
                            <button type="button" class="dt-clock-ampm-btn" title="Alternar mañana (AM) / tarde (PM)">AM</button>
                            <button type="button" class="btn btn-sm dt-clock-done-btn">Listo</button>
                        </div>
                        <div class="dt-clock-presets">
                            ${['09:00', '10:00', '11:30', '13:00', '16:00', '17:30', '19:00'].map(h => `<button type="button" class="dt-clock-preset-chip">${h}</button>`).join('')}
                        </div>
                    </div>
                </div>
            </div>`);

        const $ = selector => wrapper.querySelector(selector);
        const visible = wrapper.querySelector('input[readonly]');
        const reloj = $('.dt-analog-clock-svg'), dias = $('.calendar-days');
        const campoHora = $('[data-parte="hora"]'), campoMinuto = $('[data-parte="minuto"]'), botonAmPm = $('.dt-clock-ampm-btn');
        const hoy = new Date();
        const hoySinHora = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
        let fecha = null, hora = 10, minuto = 0, mesVisto = hoy.getMonth(), anioVisto = hoy.getFullYear();

        const escribirNativo = interceptarValor(input, HTMLInputElement.prototype, valor => { leer(valor); pintar(); });

        /** Lee "AAAA-MM-DD HH:MM" (también acepta la T de datetime-local) */
        function leer(valor) {
            const m = String(valor || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
            fecha = m ? new Date(+m[1], m[2] - 1, +m[3]) : null;
            if (m) {
                hora = m[4] !== undefined ? +m[4] : 10;
                minuto = m[5] !== undefined ? +m[5] : 0;
                mesVisto = fecha.getMonth();
                anioVisto = fecha.getFullYear();
            }
        }

        /** Si se toca el reloj sin haber elegido día, se propone mañana */
        function asegurarFecha() {
            if (fecha) return;
            fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1);
            mesVisto = fecha.getMonth();
            anioVisto = fecha.getFullYear();
        }

        function pintarCalendario() {
            $('.calendar-title').textContent = `${MESES[mesVisto]} ${anioVisto}`;
            const desfase = (new Date(anioVisto, mesVisto, 1).getDay() + 6) % 7; // semana de lunes a domingo
            const ultimo = new Date(anioVisto, mesVisto + 1, 0).getDate();
            let html = '<span></span>'.repeat(desfase);
            for (let d = 1; d <= ultimo; d++) {
                const dia = new Date(anioVisto, mesVisto, d);
                const elegido = fecha && dia.getTime() === fecha.getTime();
                html += `<button type="button" class="calendar-day${elegido ? ' selected' : ''}" data-dia="${d}" ${!permitePasado && dia < hoySinHora ? 'disabled' : ''}>${d}</button>`;
            }
            dias.innerHTML = html;
        }

        function pintarReloj() {
            $('.dt-clock-hour-group').setAttribute('transform', `rotate(${((hora % 12) * 30 + minuto * 0.5).toFixed(1)} 100 100)`);
            $('.dt-clock-minute-group').setAttribute('transform', `rotate(${minuto * 6} 100 100)`);
            if (document.activeElement !== campoHora) campoHora.value = dosCifras(hora);
            if (document.activeElement !== campoMinuto) campoMinuto.value = dosCifras(minuto);
            botonAmPm.textContent = hora >= 12 ? 'PM' : 'AM';
            botonAmPm.classList.toggle('is-pm', hora >= 12);
            const actual = `${dosCifras(hora)}:${dosCifras(minuto)}`;
            wrapper.querySelectorAll('.dt-clock-preset-chip').forEach(c => c.classList.toggle('active', c.textContent === actual));
        }

        function pintar() {
            pintarCalendario();
            pintarReloj();
            visible.value = fecha
                ? `${dosCifras(fecha.getDate())}/${dosCifras(fecha.getMonth() + 1)}/${fecha.getFullYear()} · ${dosCifras(hora)}:${dosCifras(minuto)}`
                : '';
        }

        /** Guarda el valor en el input real en formato SQL y avisa del cambio */
        function guardar() {
            escribirNativo(fecha
                ? `${fecha.getFullYear()}-${dosCifras(fecha.getMonth() + 1)}-${dosCifras(fecha.getDate())} ${dosCifras(hora)}:${dosCifras(minuto)}:00`
                : '');
            pintar();
            dispararCambio(input);
        }

        /** Fija la hora a partir de minutos desde las 00:00, pasando de día si se sale de 0-1439 */
        function aplicarMinutos(total) {
            total = Math.round(total);
            const dias = Math.floor(total / 1440);
            if (dias) {
                const nueva = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias);
                if (permitePasado || nueva >= hoySinHora) {
                    fecha = nueva;
                    mesVisto = fecha.getMonth();
                    anioVisto = fecha.getFullYear();
                }
            }
            total = ((total % 1440) + 1440) % 1440;
            hora = Math.floor(total / 60);
            minuto = total % 60;
        }

        // ------ Arrastre de las agujas
        let aguja = null, anguloAnterior = null;
        const anguloPuntero = e => {
            const r = reloj.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
            return { grados: (Math.atan2(dy, dx) * 180 / Math.PI + 450) % 360, distancia: Math.hypot(dx, dy), radio: r.width / 2 };
        };
        const diferencia = (a, b) => ((a - b + 540) % 360) - 180; // giro más corto entre dos ángulos

        function moverAguja(e, inicio) {
            asegurarFecha();
            const { grados } = anguloPuntero(e);
            const total = hora * 60 + minuto;
            if (aguja === 'minute') {
                // 6º = 1 minuto
                const delta = Math.round(diferencia(grados, anguloAnterior ?? minuto * 6) / 6);
                if (!delta && !inicio) return;
                aplicarMinutos(total + delta);
                anguloAnterior = minuto * 6;
            } else {
                const anguloHora = ((hora % 12) * 60 + minuto) / 2; // 360º = 720 min
                const giro = diferencia(grados, anguloAnterior ?? anguloHora);
                // Un clic salta a la hora pulsada; arrastrando mueve horas y minutos juntos
                const delta = inicio ? Math.round(giro / 30) * 60 : Math.round(giro * 2);
                if (!delta && !inicio) return;
                aplicarMinutos(total + delta);
                anguloAnterior = ((hora % 12) * 60 + minuto) / 2;
            }
            guardar();
        }

        reloj.addEventListener('mousedown', e => {
            const grupo = e.target.closest('[data-hand]');
            const { distancia, radio } = anguloPuntero(e);
            aguja = grupo ? grupo.dataset.hand : (distancia < radio * 0.55 ? 'hour' : 'minute');
            anguloAnterior = null;
            reloj.classList.add('dragging-hand');
            moverAguja(e, true);
        });
        window.addEventListener('mousemove', e => { if (aguja) moverAguja(e, false); });
        window.addEventListener('mouseup', () => {
            if (!aguja) return;
            aguja = null;
            reloj.classList.remove('dragging-hand');
        });

        // ------ Resto de controles del desplegable
        dias.addEventListener('click', e => {
            const boton = e.target.closest('[data-dia]');
            if (!boton) return;
            fecha = new Date(anioVisto, mesVisto, +boton.dataset.dia);
            guardar();
        });
        wrapper.querySelectorAll('[data-mes]').forEach(b => b.addEventListener('click', () => {
            mesVisto += Number(b.dataset.mes);
            if (mesVisto < 0) { mesVisto = 11; anioVisto--; }
            if (mesVisto > 11) { mesVisto = 0; anioVisto++; }
            pintarCalendario();
        }));
        [[campoHora, 23, v => hora = v], [campoMinuto, 59, v => minuto = v]].forEach(([campo, max, fijar]) => {
            campo.addEventListener('input', e => {
                e.stopPropagation();
                const v = parseInt(campo.value, 10);
                if (Number.isNaN(v)) return;
                fijar(Math.min(max, Math.max(0, v)));
                asegurarFecha();
                guardar();
            });
            campo.addEventListener('change', e => e.stopPropagation());
            campo.addEventListener('blur', pintarReloj);
        });
        botonAmPm.addEventListener('click', () => { hora = (hora + 12) % 24; asegurarFecha(); guardar(); });
        wrapper.querySelector('.dt-clock-presets').addEventListener('click', e => {
            const chip = e.target.closest('.dt-clock-preset-chip');
            if (!chip) return;
            [hora, minuto] = chip.textContent.split(':').map(Number);
            asegurarFecha();
            guardar();
        });
        $('.dt-clock-done-btn').addEventListener('click', () => { asegurarFecha(); guardar(); cerrarDesplegables(); });

        const abrir = () => { if (alternarDesplegable(wrapper)) { leer(input.value); pintar(); } };
        visible.addEventListener('click', abrir);
        $('.control-step-btn[aria-label="Abrir calendario y reloj"]').addEventListener('click', abrir);

        // Lee el valor que haya tras el reset (vacío, o el que acabe de poner rellenarFormulario)
        alResetear(input, () => { hora = 10; minuto = 0; leer(input.value); pintar(); });
        leer(input.value);
        pintar();
    });
}

// ------------------------------------------------------ Celdas de tabla

/**
 * Lista de materiales en una celda: los dos primeros como etiquetas y el resto
 * agrupados en un botón "+N más" que abre un globo con la lista completa.
 */
function celdaMateriales(texto, subtexto = '') {
    const lista = String(texto || '').split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    const chip = (m, clase = '') => `<span class="material-chip${clase}" title="${escapeHtml(m)}">${escapeHtml(m)}</span>`;
    const resto = lista.length > 2 ? `
        <button type="button" class="material-more-btn" data-materiales>+${lista.length - 2} más</button>` : '';
    const globo = lista.length > 2 ? `
        <div class="material-popover">
            <div class="material-popover-title">Materiales (${lista.length})</div>
            <div class="material-popover-list">${lista.map(m => chip(m, ' material-chip-full')).join('')}</div>
        </div>` : '';
    return `
        <div class="material-cell-wrapper">
            <div class="material-chips-row">${lista.length ? lista.slice(0, 2).map(m => chip(m)).join('') + resto : '<span class="material-empty">Sin materiales</span>'}</div>
            ${globo}
            ${subtexto ? `<small class="material-subtext">${escapeHtml(subtexto)}</small>` : ''}
        </div>`;
}

/**
 * El globo se muestra como copia flotante en el <body>: dentro de la tabla lo recortaría
 * su scroll, y position: fixed no sirve allí porque la tarjeta usa backdrop-filter.
 */
function cerrarGloboMateriales() {
    document.querySelectorAll('.material-popover-flotante').forEach(g => g.remove());
}

document.addEventListener('click', e => {
    const boton = e.target.closest('[data-materiales]');
    if (!boton) return;
    e.stopPropagation();
    cerrarGloboMateriales();
    const celda = boton.closest('.material-cell-wrapper');
    if (!alternarDesplegable(celda)) return;

    const globo = celda.querySelector('.material-popover').cloneNode(true);
    globo.classList.add('material-popover-flotante');
    document.body.appendChild(globo);
    const r = boton.getBoundingClientRect();
    const abajo = r.bottom + 8 + globo.offsetHeight <= window.innerHeight;
    globo.style.left = Math.max(8, Math.min(r.left, window.innerWidth - globo.offsetWidth - 8)) + 'px';
    globo.style.top = (abajo ? r.bottom + 8 : r.top - 8 - globo.offsetHeight) + 'px';
});

// Se cierra al pulsar fuera, con Escape o al desplazar la tabla
document.addEventListener('mousedown', e => {
    if (!e.target.closest?.('.material-popover-flotante, [data-materiales]')) cerrarGloboMateriales();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarGloboMateriales(); });
document.addEventListener('scroll', () => {
    if (!document.querySelector('.material-popover-flotante')) return;
    cerrarGloboMateriales();
    document.querySelectorAll('.material-cell-wrapper.open').forEach(c => c.classList.remove('open'));
}, true);
