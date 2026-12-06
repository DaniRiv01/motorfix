/**
 * Controlador de vista de Facturación (Cliente / Oficina / Admin)
 */
const FacturaCtrl = {
    pagina: 1,
    items: [],

    init() {
        document.getElementById('form-factura').addEventListener('submit', (e) => this.emitir(e));
        document.getElementById('btn-buscar-fac').addEventListener('click', () => this.cargar(1));
    },

    async cargarPendientes() {
        const r = await Api.post('cita_sw.php', 'pendientes_facturar');
        if (r.success) {
            UI.rellenarSelect('fac-cita', r.data, '-- Selecciona intervención finalizada --');
        }
    },

    async cargar(p = 1) {
        this.pagina = p;
        const rol = (Api.getSesion() || {}).rol;
        const gestion = rol === 'admin' || rol === 'oficina';

        const r = await Api.post('factura_sw.php', 'get', {
            page: p,
            limit: 8,
            filters: {
                texto: document.getElementById('f-fac-texto').value,
                pagada: document.getElementById('f-fac-pagada').value,
            },
        });
        if (!r.success) return UI.aviso(r.msg, false);

        this.items = r.data;
        if (!r.data.length) {
            UI.filaVacia('tbody-facturas', 9);
        } else {
            document.getElementById('tbody-facturas').innerHTML = r.data.map((f) => {
                const pagada = Number(f.pagada) === 1;
                const btnsGestion = gestion ? `
                    <button type="button" class="btn ${pagada ? 'btn-outline' : 'btn-ok'} btn-sm" data-pago="${f.id}">
                        ${pagada ? 'Desmarcar' : 'Cobrar'}
                    </button>
                    <button type="button" class="btn btn-danger btn-sm" data-del="${f.id}">Borrar</button>
                ` : '';
                return `
                    <tr>
                        <td><strong>${UI.esc(f.numero)}</strong></td>
                        <td>${UI.fecha(f.fecha)}</td>
                        <td>${UI.esc(f.cliente)}<br><small>${UI.esc(f.matricula)} · ${UI.esc(f.vehiculo)}</small></td>
                        <td>${UI.eur(f.mano_obra)}</td>
                        <td>${UI.eur(f.repuestos)}</td>
                        <td>${UI.eur(f.iva)}</td>
                        <td><strong>${UI.eur(f.total)}</strong></td>
                        <td><span class="badge ${pagada ? 'badge-pagada' : 'badge-impagada'}">${pagada ? 'Pagada' : 'Pendiente'}</span></td>
                        <td class="btn-group">
                            <a href="#modal-factura" class="btn btn-outline btn-sm" data-ver="${f.id}">Ver</a>
                            ${btnsGestion}
                        </td>
                    </tr>
                `;
            }).join('');

            const tb = document.getElementById('tbody-facturas');
            tb.querySelectorAll('[data-ver]').forEach((b) =>
                b.addEventListener('click', () => this.verDetalle(Number(b.dataset.ver))));
            tb.querySelectorAll('[data-pago]').forEach((b) =>
                b.addEventListener('click', () => this.cambiarPago(Number(b.dataset.pago))));
            tb.querySelectorAll('[data-del]').forEach((b) =>
                b.addEventListener('click', () => this.eliminar(Number(b.dataset.del))));
        }
        UI.paginador('pag-facturas', r.paginacion, (np) => this.cargar(np));
    },

    verDetalle(id) {
        const f = this.items.find((x) => Number(x.id) === id);
        if (!f) return;
        document.getElementById('det-titulo').textContent = `Factura ${f.numero}`;
        document.getElementById('det-cuerpo').innerHTML = `
            <dl>
                <dt>Fecha de emisión</dt><dd>${UI.fecha(f.fecha)}</dd>
                <dt>Cliente</dt><dd>${UI.esc(f.cliente)} (${UI.esc(f.dni)})</dd>
                <dt>Vehículo</dt><dd>${UI.esc(f.matricula)} - ${UI.esc(f.vehiculo)}</dd>
                <dt>Intervención</dt><dd>${UI.esc(f.motivo)}</dd>
                <dt>Repuestos empleados</dt><dd>${UI.esc(f.detalle_repuestos || 'Ninguno')}</dd>
                <dt>Mano de obra (${Number(f.horas).toFixed(2)} h × ${UI.eur(f.precio_hora)})</dt><dd>${UI.eur(f.mano_obra)}</dd>
                <dt>Importe repuestos</dt><dd>${UI.eur(f.repuestos)}</dd>
                <dt>Subtotal (base imponible)</dt><dd>${UI.eur(f.subtotal)}</dd>
                <dt>IVA (21%)</dt><dd>${UI.eur(f.iva)}</dd>
                <dt class="factura-total">TOTAL FACTURA</dt><dd class="factura-total">${UI.eur(f.total)}</dd>
            </dl>
        `;
    },

    async emitir(e) {
        e.preventDefault();
        const r = await Api.post('factura_sw.php', 'insert', {
            data: {
                cita_id: document.getElementById('fac-cita').value,
                precio_hora: document.getElementById('fac-precio-hora').value,
                pagada: document.getElementById('fac-pagada').value,
            },
        });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            document.getElementById('form-factura').reset();
            document.getElementById('fac-precio-hora').value = '42.00';
            this.cargarPendientes();
            this.cargar(1);
        }
    },

    async cambiarPago(id) {
        const f = this.items.find((x) => Number(x.id) === id);
        if (!f) return;
        const r = await Api.post('factura_sw.php', 'update', {
            data: { id, pagada: Number(f.pagada) === 1 ? 0 : 1 },
        });
        UI.aviso(r.msg, r.success);
        if (r.success) this.cargar(this.pagina);
    },

    async eliminar(id) {
        if (!confirm('¿Eliminar esta factura?')) return;
        const r = await Api.post('factura_sw.php', 'delete', { data: { id } });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            this.cargar(this.pagina);
            this.cargarPendientes();
        }
    },
};
