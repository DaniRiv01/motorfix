/**
 * Utilidades compartidas de pintado DOM y paginación para los controladores de vista
 */
const UI = {
    esc(valor) {
        const d = document.createElement('div');
        d.textContent = valor == null ? '' : String(valor);
        return d.innerHTML;
    },

    aviso(texto, ok = true) {
        const el = document.getElementById('msg-global');
        el.textContent = texto;
        el.className = 'alert ' + (ok ? 'alert-ok' : 'alert-err');
    },

    eur(n) {
        return Number(n || 0).toFixed(2) + ' €';
    },

    fecha(str, conHora = false) {
        if (!str) return '-';
        const [f, h] = String(str).split(' ');
        const [y, m, d] = f.split('-');
        return conHora && h ? `${d}/${m}/${y} ${h.slice(0, 5)}` : `${d}/${m}/${y}`;
    },

    rellenarSelect(id, lista, textoVacio = null) {
        const sel = document.getElementById(id);
        if (!sel) return;
        sel.innerHTML = '';
        if (textoVacio !== null) {
            const o = document.createElement('option');
            o.value = '';
            o.textContent = textoVacio;
            sel.appendChild(o);
        }
        (lista || []).forEach((it) => {
            const o = document.createElement('option');
            o.value = it.id;
            o.textContent = it.nombre || it.resumen;
            sel.appendChild(o);
        });
    },

    filaVacia(tbodyId, cols, texto = 'No hay registros para mostrar.') {
        document.getElementById(tbodyId).innerHTML =
            `<tr><td colspan="${cols}" class="empty-row">${this.esc(texto)}</td></tr>`;
    },

    paginador(contenedorId, pag, alCambiar) {
        const el = document.getElementById(contenedorId);
        if (!pag) {
            el.innerHTML = '';
            return;
        }
        el.innerHTML = `
            <span>Total: <strong>${pag.total}</strong> registros · Página ${pag.pagina} de ${pag.paginas}</span>
            <div class="btn-group">
                <button type="button" class="btn btn-outline btn-sm" data-p="${pag.pagina - 1}" ${pag.pagina <= 1 ? 'disabled' : ''}>Anterior</button>
                <button type="button" class="btn btn-outline btn-sm" data-p="${pag.pagina + 1}" ${pag.pagina >= pag.paginas ? 'disabled' : ''}>Siguiente</button>
            </div>
        `;
        el.querySelectorAll('button[data-p]').forEach((b) => {
            b.addEventListener('click', () => alCambiar(Number(b.dataset.p)));
        });
    },
};
