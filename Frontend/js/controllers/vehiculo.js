/**
 * Controlador de vista de Vehículos (Cliente / Oficina / Admin)
 */
const VehiculoCtrl = {
    pagina: 1,
    items: [],

    init() {
        document.getElementById('form-vehiculo').addEventListener('submit', (e) => this.guardar(e));
        document.getElementById('veh-limpiar').addEventListener('click', () => this.limpiar());
        document.getElementById('btn-buscar-veh').addEventListener('click', () => this.cargar(1));
    },

    async cargar(p = 1) {
        this.pagina = p;
        const r = await Api.post('vehiculo_sw.php', 'get', {
            page: p,
            limit: 8,
            filters: { texto: document.getElementById('f-veh-texto').value },
        });
        if (!r.success) return UI.aviso(r.msg, false);

        this.items = r.data;
        if (!r.data.length) {
            UI.filaVacia('tbody-vehiculos', 6);
        } else {
            document.getElementById('tbody-vehiculos').innerHTML = r.data.map((v) => `
                <tr>
                    <td><strong>${UI.esc(v.matricula)}</strong></td>
                    <td>${UI.esc(v.marca + ' ' + v.modelo)}</td>
                    <td>${UI.esc(v.anio || '-')}</td>
                    <td>${UI.esc(v.color || '-')}</td>
                    <td>${UI.esc(v.cliente)}</td>
                    <td class="btn-group">
                        <button type="button" class="btn btn-outline btn-sm" data-edit="${v.id}">Editar</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del="${v.id}">Borrar</button>
                    </td>
                </tr>
            `).join('');

            const tb = document.getElementById('tbody-vehiculos');
            tb.querySelectorAll('[data-edit]').forEach((b) =>
                b.addEventListener('click', () => this.editar(Number(b.dataset.edit))));
            tb.querySelectorAll('[data-del]').forEach((b) =>
                b.addEventListener('click', () => this.eliminar(Number(b.dataset.del))));
        }
        UI.paginador('pag-vehiculos', r.paginacion, (np) => this.cargar(np));
    },

    async cargarSelect() {
        const r = await Api.post('vehiculo_sw.php', 'lista');
        if (r.success) UI.rellenarSelect('cit-vehiculo', r.data, '-- Selecciona vehículo --');
    },

    editar(id) {
        const v = this.items.find((x) => Number(x.id) === id);
        if (!v) return;
        document.getElementById('veh-id').value = v.id;
        document.getElementById('veh-cliente').value = v.cliente_id;
        document.getElementById('veh-matricula').value = v.matricula;
        document.getElementById('veh-marca').value = v.marca;
        document.getElementById('veh-modelo').value = v.modelo;
        document.getElementById('veh-anio').value = v.anio || '';
        document.getElementById('veh-color').value = v.color || '';
        document.getElementById('box-vehiculo').open = true;
    },

    limpiar() {
        document.getElementById('form-vehiculo').reset();
        document.getElementById('veh-id').value = '';
    },

    async guardar(e) {
        e.preventDefault();
        const id = document.getElementById('veh-id').value;
        const r = await Api.post('vehiculo_sw.php', id ? 'update' : 'insert', {
            data: {
                id,
                cliente_id: document.getElementById('veh-cliente').value,
                matricula: document.getElementById('veh-matricula').value,
                marca: document.getElementById('veh-marca').value,
                modelo: document.getElementById('veh-modelo').value,
                anio: document.getElementById('veh-anio').value,
                color: document.getElementById('veh-color').value,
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
        if (!confirm('¿Eliminar este vehículo?')) return;
        const r = await Api.post('vehiculo_sw.php', 'delete', { data: { id } });
        UI.aviso(r.msg, r.success);
        if (r.success) {
            this.cargar(this.pagina);
            this.cargarSelect();
        }
    },
};
