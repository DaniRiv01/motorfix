/**
 * Controlador de vista de Administración (Usuarios, Roles y Métricas)
 */
const AdminCtrl = {
    pagina: 1,
    items: [],

    init() {
        document.getElementById('form-usuario').addEventListener('submit', (e) => this.guardar(e));
        document.getElementById('usu-limpiar').addEventListener('click', () => this.limpiar());
        document.getElementById('btn-buscar-usu').addEventListener('click', () => this.cargarUsuarios(1));
        document.getElementById('btn-refrescar-metricas').addEventListener('click', () => this.cargarMetricas());
    },

    async cargarMetricas() {
        const r = await Api.post('usuario_sw.php', 'metricas');
        if (!r.success) return;
        const d = r.data;
        const fac = d.facturas || {};
        const cit = d.por_cita || {};

        const tarjetas = [
            ['Clientes registrados', d.clientes],
            ['Vehículos en taller', d.vehiculos],
            ['Citas totales', d.citas],
            ['En reparación', cit.en_reparacion || 0],
            ['Facturas emitidas', fac.emitidas || 0],
            ['Total facturado', UI.eur(fac.facturado)],
            ['Total cobrado', UI.eur(fac.cobrado)],
            ['Pendiente de cobro', UI.eur(fac.pendiente)],
        ];

        document.getElementById('grid-metricas').innerHTML = tarjetas.map(([titulo, valor]) => `
            <article class="stat-card">
                <div class="stat-label">${UI.esc(titulo)}</div>
                <div class="stat-value">${UI.esc(valor)}</div>
            </article>
        `).join('');
    },

    async cargarUsuarios(p = 1) {
        this.pagina = p;
        const r = await Api.post('usuario_sw.php', 'get', {
            page: p,
            limit: 8,
            filters: {
                texto: document.getElementById('f-usu-texto').value,
                rol: document.getElementById('f-usu-rol').value,
            },
        });
        if (!r.success) return UI.aviso(r.msg, false);

        this.items = r.data;
        if (!r.data.length) {
            UI.filaVacia('tbody-usuarios', 5);
        } else {
            document.getElementById('tbody-usuarios').innerHTML = r.data.map((u) => `
                <tr>
                    <td>#${u.id}</td>
                    <td><strong>${UI.esc(u.nombre)}</strong></td>
                    <td>${UI.esc(u.email)}</td>
                    <td><span class="badge">${UI.esc(u.rol)}</span></td>
                    <td class="btn-group">
                        <button type="button" class="btn btn-outline btn-sm" data-edit="${u.id}">Editar</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del="${u.id}">Borrar</button>
                    </td>
                </tr>
            `).join('');

            const tb = document.getElementById('tbody-usuarios');
            tb.querySelectorAll('[data-edit]').forEach((b) =>
                b.addEventListener('click', () => this.editar(Number(b.dataset.edit))));
            tb.querySelectorAll('[data-del]').forEach((b) =>
                b.addEventListener('click', () => this.eliminar(Number(b.dataset.del))));
        }
        UI.paginador('pag-usuarios', r.paginacion, (np) => this.cargarUsuarios(np));
    },

    editar(id) {
        const u = this.items.find((x) => Number(x.id) === id);
        if (!u) return;
        document.getElementById('usu-id').value = u.id;
        document.getElementById('usu-nombre').value = u.nombre;
        document.getElementById('usu-email').value = u.email;
        document.getElementById('usu-rol').value = u.rol;
        document.getElementById('usu-pass').value = '';
        document.getElementById('box-usuario').open = true;
    },

    limpiar() {
        document.getElementById('form-usuario').reset();
        document.getElementById('usu-id').value = '';
    },

    async guardar(e) {
        e.preventDefault();
        const id = document.getElementById('usu-id').value;
        const r = await Api.post('usuario_sw.php', id ? 'update' : 'insert', {
            data: {
                id,
                nombre: document.getElementById('usu-nombre').value,
                email: document.getElementById('usu-email').value,
                rol: document.getElementById('usu-rol').value,
                password: document.getElementById('usu-pass').value,
            },
        });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            this.limpiar();
            this.cargarUsuarios(this.pagina);
            this.cargarMetricas();
            CitaCtrl.cargarMecanicos();
        }
    },

    async eliminar(id) {
        if (!confirm('¿Eliminar este usuario?')) return;
        const r = await Api.post('usuario_sw.php', 'delete', { data: { id } });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            this.cargarUsuarios(this.pagina);
            this.cargarMetricas();
        }
    },
};
