/**
 * Controlador de vista de la Hoja de Trabajo del Mecánico
 */
const TallerCtrl = {
    pagina: 1,
    items: [],

    init() {
        document.getElementById('form-parte').addEventListener('submit', (e) => this.guardar(e));
        document.getElementById('btn-buscar-par').addEventListener('click', () => this.cargar(1));
    },

    async cargar(p = 1) {
        this.pagina = p;
        const r = await Api.post('cita_sw.php', 'get', {
            page: p,
            limit: 8,
            filters: { estado: document.getElementById('f-par-estado').value },
        });
        if (!r.success) return UI.aviso(r.msg, false);

        this.items = r.data;
        if (!r.data.length) {
            UI.filaVacia('tbody-partes', 7, 'No tienes intervenciones asignadas.');
        } else {
            document.getElementById('tbody-partes').innerHTML = r.data.map((c) => `
                <tr>
                    <td>${UI.fecha(c.fecha, true)}</td>
                    <td><strong>${UI.esc(c.matricula)}</strong> · ${UI.esc(c.vehiculo)}</td>
                    <td>${UI.esc(c.motivo)}</td>
                    <td>${Number(c.horas).toFixed(2)} h</td>
                    <td>${UI.esc(c.repuestos || '-')} (${UI.eur(c.importe_repuestos)})</td>
                    <td><span class="badge badge-${c.estado}">${CitaCtrl.ETIQUETAS[c.estado] || c.estado}</span></td>
                    <td>
                        <button type="button" class="btn btn-outline btn-sm" data-sel="${c.id}">Imputar</button>
                    </td>
                </tr>
            `).join('');

            document.getElementById('tbody-partes').querySelectorAll('[data-sel]').forEach((b) =>
                b.addEventListener('click', () => this.seleccionar(Number(b.dataset.sel))));
        }
        UI.paginador('pag-partes', r.paginacion, (np) => this.cargar(np));
    },

    seleccionar(id) {
        const c = this.items.find((x) => Number(x.id) === id);
        if (!c) return;
        document.getElementById('par-id').value = c.id;
        document.getElementById('par-info').value = `${c.matricula} - ${c.motivo}`;
        document.getElementById('par-estado').value = c.estado === 'pendiente' ? 'en_reparacion' : c.estado;
        document.getElementById('par-horas').value = c.horas;
        document.getElementById('par-importe').value = c.importe_repuestos;
        document.getElementById('par-repuestos').value = c.repuestos || '';
        document.getElementById('par-obs').value = c.observaciones || '';
        document.getElementById('box-parte').open = true;
    },

    async guardar(e) {
        e.preventDefault();
        const id = document.getElementById('par-id').value;
        if (!id) return UI.aviso('Selecciona primero una intervención de la tabla.', false);

        const r = await Api.post('cita_sw.php', 'update', {
            data: {
                id,
                estado: document.getElementById('par-estado').value,
                horas: document.getElementById('par-horas').value,
                importe_repuestos: document.getElementById('par-importe').value,
                repuestos: document.getElementById('par-repuestos').value,
                observaciones: document.getElementById('par-obs').value,
            },
        });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            document.getElementById('box-parte').open = false;
            this.cargar(this.pagina);
        }
    },
};
