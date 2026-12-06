/**
 * Controlador de vista de Clientes (Admin / Oficina)
 */
const ClienteCtrl = {
    pagina: 1,
    items: [],

    init() {
        document.getElementById('form-cliente').addEventListener('submit', (e) => this.guardar(e));
        document.getElementById('cli-limpiar').addEventListener('click', () => this.limpiar());
        document.getElementById('btn-buscar-cli').addEventListener('click', () => this.cargar(1));
    },

    async cargar(p = 1) {
        this.pagina = p;
        const r = await Api.post('cliente_sw.php', 'get', {
            page: p,
            limit: 8,
            filters: { texto: document.getElementById('f-cli-texto').value },
        });
        if (!r.success) return UI.aviso(r.msg, false);

        this.items = r.data;
        if (!r.data.length) {
            UI.filaVacia('tbody-clientes', 6);
        } else {
            document.getElementById('tbody-clientes').innerHTML = r.data.map((c) => `
                <tr>
                    <td><strong>${UI.esc(c.dni)}</strong></td>
                    <td>${UI.esc(c.nombre + ' ' + c.apellidos)}</td>
                    <td>${UI.esc(c.telefono)}</td>
                    <td>${UI.esc(c.email || '-')}</td>
                    <td><span class="badge">${c.vehiculos}</span></td>
                    <td class="btn-group">
                        <button type="button" class="btn btn-outline btn-sm" data-edit="${c.id}">Editar</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del="${c.id}">Borrar</button>
                    </td>
                </tr>
            `).join('');

            const tb = document.getElementById('tbody-clientes');
            tb.querySelectorAll('[data-edit]').forEach((b) =>
                b.addEventListener('click', () => this.editar(Number(b.dataset.edit))));
            tb.querySelectorAll('[data-del]').forEach((b) =>
                b.addEventListener('click', () => this.eliminar(Number(b.dataset.del))));
        }
        UI.paginador('pag-clientes', r.paginacion, (np) => this.cargar(np));
    },

    async cargarSelect() {
        const r = await Api.post('cliente_sw.php', 'lista');
        if (r.success) UI.rellenarSelect('veh-cliente', r.data, '-- Selecciona cliente --');
    },

    editar(id) {
        const c = this.items.find((x) => Number(x.id) === id);
        if (!c) return;
        document.getElementById('cli-id').value = c.id;
        document.getElementById('cli-dni').value = c.dni;
        document.getElementById('cli-nombre').value = c.nombre;
        document.getElementById('cli-apellidos').value = c.apellidos;
        document.getElementById('cli-telefono').value = c.telefono;
        document.getElementById('cli-email').value = c.email || '';
        document.getElementById('cli-direccion').value = c.direccion || '';
        document.getElementById('box-cliente').open = true;
    },

    limpiar() {
        document.getElementById('form-cliente').reset();
        document.getElementById('cli-id').value = '';
    },

    async guardar(e) {
        e.preventDefault();
        const id = document.getElementById('cli-id').value;
        const r = await Api.post('cliente_sw.php', id ? 'update' : 'insert', {
            data: {
                id,
                dni: document.getElementById('cli-dni').value,
                nombre: document.getElementById('cli-nombre').value,
                apellidos: document.getElementById('cli-apellidos').value,
                telefono: document.getElementById('cli-telefono').value,
                email: document.getElementById('cli-email').value,
                direccion: document.getElementById('cli-direccion').value,
            },
        });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            this.limpiar();
            this.cargar(this.pagina);
            this.cargarSelect();
        }
    },

    async eliminar(id) {
        if (!confirm('¿Eliminar este cliente y sus vehículos asociados?')) return;
        const r = await Api.post('cliente_sw.php', 'delete', { data: { id } });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            this.cargar(this.pagina);
            this.cargarSelect();
            VehiculoCtrl.cargar(1);
        }
    },
};
