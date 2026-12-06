/**
 * Controlador de vista de Citas (Cliente / Oficina / Admin)
 */
const CitaCtrl = {
    pagina: 1,
    items: [],

    ETIQUETAS: {
        pendiente: 'Pendiente',
        confirmada: 'Confirmada',
        en_reparacion: 'En reparación',
        finalizada: 'Finalizada',
        cancelada: 'Cancelada',
    },

    init() {
        document.getElementById('form-cita').addEventListener('submit', (e) => this.guardar(e));
        document.getElementById('cit-limpiar').addEventListener('click', () => this.limpiar());
        document.getElementById('btn-buscar-cit').addEventListener('click', () => this.cargar(1));
    },

    async cargarMecanicos() {
        const r = await Api.post('usuario_sw.php', 'mecanicos');
        if (r.success) UI.rellenarSelect('cit-mecanico', r.data, '-- Sin asignar --');
    },

    async cargar(p = 1) {
        this.pagina = p;
        const rol = (Api.getSesion() || {}).rol;
        const r = await Api.post('cita_sw.php', 'get', {
            page: p,
            limit: 8,
            filters: {
                texto: document.getElementById('f-cit-texto').value,
                estado: document.getElementById('f-cit-estado').value,
            },
        });
        if (!r.success) return UI.aviso(r.msg, false);

        this.items = r.data;
        if (!r.data.length) {
            UI.filaVacia('tbody-citas', 8);
        } else {
            document.getElementById('tbody-citas').innerHTML = r.data.map((c) => {
                let acciones = '';
                if (rol === 'cliente') {
                    acciones = c.estado === 'pendiente'
                        ? `<button type="button" class="btn btn-danger btn-sm" data-cancel="${c.id}">Cancelar</button>`
                        : '-';
                } else {
                    acciones = `
                        <button type="button" class="btn btn-outline btn-sm" data-edit="${c.id}">Gestionar</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del="${c.id}">Borrar</button>
                    `;
                }
                return `
                    <tr>
                        <td>${UI.fecha(c.fecha, true)}</td>
                        <td><strong>${UI.esc(c.matricula)}</strong><br><small>${UI.esc(c.vehiculo)}</small></td>
                        <td>${UI.esc(c.cliente)}</td>
                        <td>${UI.esc(c.motivo)}</td>
                        <td>${UI.esc(c.mecanico || 'Sin asignar')}</td>
                        <td>${Number(c.horas).toFixed(2)} h · ${UI.eur(c.importe_repuestos)}</td>
                        <td><span class="badge badge-${c.estado}">${this.ETIQUETAS[c.estado] || c.estado}</span></td>
                        <td class="btn-group">${acciones}</td>
                    </tr>
                `;
            }).join('');

            const tb = document.getElementById('tbody-citas');
            tb.querySelectorAll('[data-edit]').forEach((b) =>
                b.addEventListener('click', () => this.editar(Number(b.dataset.edit))));
            tb.querySelectorAll('[data-del]').forEach((b) =>
                b.addEventListener('click', () => this.eliminar(Number(b.dataset.del))));
            tb.querySelectorAll('[data-cancel]').forEach((b) =>
                b.addEventListener('click', () => this.cancelar(Number(b.dataset.cancel))));
        }
        UI.paginador('pag-citas', r.paginacion, (np) => this.cargar(np));
    },

    editar(id) {
        const c = this.items.find((x) => Number(x.id) === id);
        if (!c) return;
        document.getElementById('cit-id').value = c.id;
        document.getElementById('cit-vehiculo').value = c.vehiculo_id;
        document.getElementById('cit-fecha').value = String(c.fecha).replace(' ', 'T').slice(0, 16);
        document.getElementById('cit-motivo').value = c.motivo;
        document.getElementById('cit-mecanico').value = c.mecanico_id || '';
        document.getElementById('cit-estado').value = c.estado;
        document.getElementById('cit-horas').value = c.horas;
        document.getElementById('cit-importe').value = c.importe_repuestos;
        document.getElementById('cit-repuestos').value = c.repuestos || '';
        document.getElementById('cit-obs').value = c.observaciones || '';
        document.getElementById('box-cita').open = true;
    },

    limpiar() {
        document.getElementById('form-cita').reset();
        document.getElementById('cit-id').value = '';
    },

    async guardar(e) {
        e.preventDefault();
        const id = document.getElementById('cit-id').value;
        const r = await Api.post('cita_sw.php', id ? 'update' : 'insert', {
            data: {
                id,
                vehiculo_id: document.getElementById('cit-vehiculo').value,
                fecha: document.getElementById('cit-fecha').value,
                motivo: document.getElementById('cit-motivo').value,
                mecanico_id: document.getElementById('cit-mecanico').value,
                estado: document.getElementById('cit-estado').value,
                horas: document.getElementById('cit-horas').value,
                importe_repuestos: document.getElementById('cit-importe').value,
                repuestos: document.getElementById('cit-repuestos').value,
                observaciones: document.getElementById('cit-obs').value,
            },
        });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            this.limpiar();
            this.cargar(this.pagina);
            const rol = (Api.getSesion() || {}).rol;
            if (rol === 'admin' || rol === 'oficina') FacturaCtrl.cargarPendientes();
        }
    },

    async cancelar(id) {
        if (!confirm('¿Cancelar esta solicitud de cita?')) return;
        const r = await Api.post('cita_sw.php', 'update', { data: { id, estado: 'cancelada' } });
        UI.aviso(r.msg, r.success);
        if (r.success) this.cargar(this.pagina);
    },

    async eliminar(id) {
        if (!confirm('¿Eliminar esta cita?')) return;
        const r = await Api.post('cita_sw.php', 'delete', { data: { id } });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            this.cargar(this.pagina);
            FacturaCtrl.cargarPendientes();
        }
    },
};
