// =========================================================================
// VISTA DE TABLAS: plantillas, formato de datos y pintado con filtros (MVC - VIEW)
// =========================================================================

const ICONO_BUSCAR = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';
const ICONO_MAS = '<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';
const ICONO_EMBUDO = '<svg viewBox="0 0 24 24"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>';

// ------------------------------------------------------------ Plantillas HTML

/**
 * Cabecera de sección: título, barra de búsqueda/filtros opcional y botón "+" opcional.
 * La barra (plantillaBuscador) va en la misma fila que el título, como en master.
 */
function plantillaCabecera(titulo, idBotonNuevo = null, textoBoton = 'Nuevo', barra = '') {
    const boton = idBotonNuevo
        ? `<button type="button" id="${idBotonNuevo}" class="control-step-btn" title="${textoBoton}" aria-label="${textoBoton}">${ICONO_MAS}</button>`
        : '';
    return `<div class="section-header-row"><h2>${titulo}</h2>${barra ? `<div class="table-toolbar">${barra}${boton}</div>` : boton}</div>`;
}

/**
 * Buscador con, opcionalmente, un filtro. El filtro va dentro de un menú desplegable
 * (botón con embudo) junto con "Limpiar filtros".
 */
function plantillaBuscador(idBuscador, placeholder, idFiltro = null, opcionesFiltro = []) {
    const filtro = idFiltro ? `
        <div class="table-filter-menu">
            <button type="button" class="control-step-btn table-filter-toggle" title="Filtros" aria-label="Abrir filtros de tabla">${ICONO_EMBUDO}</button>
            <div class="table-filter-dropdown">
                <span class="table-filter-dropdown-title">Filtros</span>
                <select id="${idFiltro}" class="table-filter-select" aria-label="Filtro">${opcionesFiltro.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>
                <button type="button" class="btn btn-secondary btn-sm table-filter-reset-btn" data-filter-reset>Limpiar filtros</button>
            </div>
        </div>` : '';
    return `<div class="table-search-box">${ICONO_BUSCAR}<input type="search" id="${idBuscador}" placeholder="${placeholder}"></div>${filtro}`;
}

/** Celda con la muestra de color del vehículo, su código y su nombre */
function celdaColor(color) {
    const hex = normalizarHex(color);
    return `
        <div class="veh-color-cell-badge" title="${nombreColor(hex)} (${hex})">
            <span class="veh-color-cell-dot" style="background-color:${hex}"></span>
            <div class="veh-color-cell-info"><strong class="veh-color-cell-code">${hex}</strong><small class="veh-color-cell-name">${nombreColor(hex)}</small></div>
        </div>`;
}

/**
 * Tabla vacía con sus columnas y su barra de paginación; el contenido lo rellena crearTabla().
 * Por defecto la tabla se estira hasta el alto disponible; con ajustada = true ocupa solo lo que necesita.
 */
function plantillaTabla(idTbody, columnas, ajustada = false) {
    return `
        <div class="table-wrapper${ajustada ? ' table-wrapper-ajustada' : ''}">
            <table>
                <thead><tr>${columnas.map(c => `<th>${c}</th>`).join('')}</tr></thead>
                <tbody id="${idTbody}"></tbody>
            </table>
        </div>
        <div id="${idTbody}Paginacion" class="table-pagination hidden"></div>`;
}

const OPCIONES_ESTADO_CITA = [
    ['', 'Estado: Todos'], ['pendiente', 'Pendiente'], ['confirmada', 'Confirmada'],
    ['en_proceso', 'En proceso'], ['finalizada', 'Finalizada'], ['cancelada', 'Cancelada']
];

// ----------------------------------------------------------- Formato de datos

function formatearFecha(fecha) {
    if (!fecha) return '-';
    return new Date(String(fecha).replace(' ', 'T')).toLocaleString('es-ES', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
}

function formatearEuro(valor) {
    return Number(valor || 0).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
}

function badgeEstado(estado) {
    const clases = { pendiente: 'badge-warning', confirmada: 'badge-info', en_proceso: 'badge-info', finalizada: 'badge-success', cancelada: 'badge-danger' };
    const textos = { pendiente: 'Pendiente', confirmada: 'Confirmada', en_proceso: 'En proceso', finalizada: 'Finalizada', cancelada: 'Cancelada' };
    return `<span class="badge ${clases[estado] || ''}">${textos[estado] || escapeHtml(estado)}</span>`;
}

function badgePagada(pagada) {
    return Number(pagada) ? '<span class="badge badge-success">Pagada</span>' : '<span class="badge badge-warning">Pendiente</span>';
}

/** Botón de acción de fila; el controlador lo detecta por data-accion (luego se agrupa en el menú "Acciones") */
function botonAccion(accion, id, texto, clase = 'btn-secondary') {
    return `<button type="button" class="btn btn-sm ${clase}" data-accion="${accion}" data-id="${id}">${texto}</button>`;
}

// ---------------------------------------------------- Menú de acciones de fila

/** Icono de cada acción según su texto */
function iconoAccion(texto, peligro) {
    const t = texto.toLowerCase();
    const svg = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
    if (/eliminar|borrar/.test(t)) return svg('<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>');
    if (/cancelar/.test(t)) return svg('<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>');
    if (/factura/.test(t)) return svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>');
    if (/pagada|pendiente|cobr/.test(t)) return svg('<rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line>');
    if (/gestionar|confirmar/.test(t)) return svg('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>');
    if (/parte|trabajo/.test(t)) return svg('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>');
    if (peligro) return svg('<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>');
    return svg('<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>');
}

/**
 * Agrupa los botones de acción de cada celda en un desplegable compacto "Acciones"
 * con iconos. Los botones conservan data-accion / data-id, así que el controlador no cambia.
 */
function agruparAccionesEnMenu(tbody) {
    tbody.querySelectorAll('td').forEach(td => {
        const botones = [...td.querySelectorAll('button.btn[data-accion]')];
        if (!botones.length) return;
        const menu = document.createElement('div');
        menu.className = 'table-actions-menu';
        botones.forEach(b => {
            const texto = b.textContent.trim();
            const peligro = b.classList.contains('btn-danger');
            const exito = !peligro && !b.classList.contains('btn-secondary');
            b.className = 'table-actions-item' + (peligro ? ' is-danger' : exito ? ' is-success' : '');
            b.innerHTML = `<span class="table-actions-item-icon">${iconoAccion(texto, peligro)}</span><span class="table-actions-item-label">${escapeHtml(texto)}</span>`;
            menu.appendChild(b);
        });
        const desplegable = document.createElement('div');
        desplegable.className = 'table-actions-dropdown';
        desplegable.innerHTML = `
            <button type="button" class="table-actions-toggle" aria-label="Opciones de fila">
                <svg class="table-actions-dots" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.8"></circle><circle cx="12" cy="12" r="1.8"></circle><circle cx="12" cy="19" r="1.8"></circle></svg>
                <span>Acciones</span>
                <svg class="table-actions-chevron" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </button>`;
        desplegable.appendChild(menu);
        td.querySelector('.actions-row')?.remove();
        td.classList.add('td-actions-cell');
        td.appendChild(desplegable);
    });
}

/** Abre el menú de acciones hacia arriba si no cabe debajo (últimas filas) */
function abrirMenuAcciones(desplegable) {
    if (!alternarDesplegable(desplegable)) return;
    const wrapper = desplegable.closest('.table-wrapper').getBoundingClientRect();
    const boton = desplegable.querySelector('.table-actions-toggle').getBoundingClientRect();
    const altoMenu = Math.max(96, desplegable.querySelectorAll('.table-actions-item').length * 40 + 20);
    const abajo = wrapper.bottom - boton.bottom, arriba = boton.top - wrapper.top - 42;
    desplegable.classList.toggle('open-up', abajo < altoMenu && arriba > abajo);
}

// ------------------------------------------------------- Pintado de la tabla

/**
 * Crea una tabla con PAGINACIÓN DE SERVIDOR: cada página, búsqueda o filtro es una
 * petición AJAX al servicio web con { filters, paginated: true, page, offset }.
 *
 * @param {object} cfg
 *   tbodyId      id del <tbody>
 *   servicio     servicio web que devuelve el listado (p. ej. 'cita_sw.php')
 *   action       acción del listado (por defecto 'get')
 *   fila         función (registro) => HTML del <tr>
 *   vacio        texto cuando no hay registros
 *   buscadorId   id del input de búsqueda (opcional) -> filters.texto
 *   filtroId     id del select de filtro (opcional)  -> filters[campoFiltro]
 *   campoFiltro  nombre del filtro del select (por defecto 'estado')
 *   filtrosFijos filtros que se envían siempre (p. ej. { orden: 'trabajo' })
 *   porPagina    registros por página (offset)
 *   acciones     { nombreAccion: (id) => {...} } para los botones data-accion
 *   detalle      función (registro) => configuración de mostrarDetalle(); hace clicable la fila
 */
function crearTabla({ tbodyId, servicio, action = 'get', fila, vacio = 'No hay registros.', buscadorId = null,
                      filtroId = null, campoFiltro = 'estado', filtrosFijos = {}, porPagina = 10, acciones = {}, detalle = null }) {
    const tbody = document.getElementById(tbodyId);
    const wrapper = tbody.closest('.table-wrapper');
    const paginacion = document.getElementById(tbodyId + 'Paginacion');
    const numColumnas = tbody.closest('table').querySelectorAll('thead th').length;
    const buscador = buscadorId ? document.getElementById(buscadorId) : null;
    const filtro = filtroId ? document.getElementById(filtroId) : null;
    const menuFiltro = filtro ? filtro.closest('.table-filter-menu') : null;

    let registros = [];
    let pagina = 1;
    let primeraCarga = true;
    let peticionActual = 0; // descarta respuestas antiguas si el usuario escribe rápido

    async function cargar() {
        const filters = { ...filtrosFijos };
        if (buscador && buscador.value.trim()) filters.texto = buscador.value.trim();
        if (filtro && filtro.value !== '') filters[campoFiltro] = filtro.value;
        const hayFiltros = Boolean(filters.texto || (filtro && filtro.value !== ''));
        if (menuFiltro) menuFiltro.querySelector('.table-filter-toggle').classList.toggle('has-active-filters', Boolean(filtro.value));

        if (primeraCarga) mostrarSkeletonTabla(tbody, numColumnas);
        const numero = ++peticionActual;
        const respuesta = await peticionSW(servicio, action, {}, { filters, paginated: true, page: pagina, offset: porPagina }, true);
        if (numero !== peticionActual) return;
        primeraCarga = false;
        if (!respuesta.success) return mostrarRespuesta(respuesta);

        registros = respuesta.data;
        pagina = respuesta.page;
        tbody.innerHTML = registros.length
            ? registros.map(fila).join('')
            : `<tr><td colspan="${numColumnas}"><div class="table-empty">${hayFiltros ? 'No se encontraron registros que coincidan con la búsqueda o filtros.' : vacio}</div></td></tr>`;
        agruparAccionesEnMenu(tbody);
        if (detalle && registros.length) {
            [...tbody.rows].forEach(tr => {
                tr.classList.add('table-row-clickable');
                tr.tabIndex = 0;
                tr.title = 'Pulsa para ver todos los detalles';
            });
        }
        wrapper.scrollTop = 0;
        pintarPaginacion(respuesta.total, respuesta.pages);
    }

    /** Barra inferior: "Mostrando 11–20 de 32 registros" + botones de página */
    function pintarPaginacion(total, paginas) {
        paginacion.classList.toggle('hidden', total === 0);
        if (total === 0) return;

        const desde = (pagina - 1) * porPagina + 1;
        const hasta = Math.min(pagina * porPagina, total);
        // Páginas visibles: primera, última y las dos vecinas de la actual
        const numeros = [];
        for (let p = 1; p <= paginas; p++) {
            if (p === 1 || p === paginas || Math.abs(p - pagina) <= 1) numeros.push(p);
            else if (numeros[numeros.length - 1] !== '…') numeros.push('…');
        }
        const flecha = (destino, puntos, etiqueta, desactivado) =>
            `<button type="button" class="control-step-btn table-page-nav" data-pagina="${destino}" aria-label="${etiqueta}" ${desactivado ? 'disabled' : ''}>
                <svg viewBox="0 0 24 24"><polyline points="${puntos}"></polyline></svg>
            </button>`;

        paginacion.innerHTML = `
            <span class="table-pagination-info">Mostrando ${desde}–${hasta} de ${total} registros</span>
            <div class="table-pagination-controls">
                ${flecha(pagina - 1, '15 18 9 12 15 6', 'Página anterior', pagina <= 1)}
                ${numeros.map(p => p === '…'
                    ? '<span class="table-pagination-info">…</span>'
                    : `<button type="button" class="table-page-btn${p === pagina ? ' active' : ''}" data-pagina="${p}">${p}</button>`).join('')}
                ${flecha(pagina + 1, '9 18 15 12 9 6', 'Página siguiente', pagina >= paginas)}
            </div>`;
    }

    paginacion.addEventListener('click', e => {
        const boton = e.target.closest('[data-pagina]');
        if (boton && !boton.disabled) {
            pagina = Number(boton.dataset.pagina);
            cargar();
        }
    });

    // La búsqueda espera a que el usuario deje de escribir (300 ms) y vuelve a la página 1
    let espera;
    if (buscador) buscador.addEventListener('input', () => {
        clearTimeout(espera);
        espera = setTimeout(() => { pagina = 1; cargar(); }, 300);
    });
    if (filtro) filtro.addEventListener('change', () => { pagina = 1; cargar(); });
    if (menuFiltro) {
        menuFiltro.querySelector('.table-filter-toggle').addEventListener('click', e => {
            e.stopPropagation();
            alternarDesplegable(menuFiltro);
        });
        menuFiltro.querySelector('[data-filter-reset]').addEventListener('click', () => {
            if (buscador) buscador.value = '';
            filtro.selectedIndex = 0;
            cerrarDesplegables();
            pagina = 1;
            cargar();
        });
    }

    // Delegación de eventos: un único listener para el menú, los botones y la fila
    tbody.addEventListener('click', e => {
        const desplegable = e.target.closest('.table-actions-toggle');
        if (desplegable) return abrirMenuAcciones(desplegable.parentElement);

        const boton = e.target.closest('[data-accion]');
        if (boton && acciones[boton.dataset.accion]) {
            cerrarDesplegables();
            return acciones[boton.dataset.accion](Number(boton.dataset.id));
        }
        if (detalle && !e.target.closest('button, a, .table-actions-dropdown, .material-cell-wrapper')) abrirDetalle(e.target.closest('tr'));
    });
    tbody.addEventListener('keydown', e => {
        if (detalle && e.key === 'Enter' && e.target.matches('tr')) abrirDetalle(e.target);
    });

    function abrirDetalle(tr) {
        const registro = registros[[...tbody.rows].indexOf(tr)];
        if (registro) mostrarDetalle(detalle(registro));
    }

    cargar();

    return {
        /** Vuelve a pedir la página actual (tras insertar, editar o borrar) */
        recargar: cargar,
        /** Busca un registro de la página actual */
        buscar(campo, valor) { return registros.find(r => Number(r[campo]) === Number(valor)); }
    };
}
