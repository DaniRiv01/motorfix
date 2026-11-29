// =========================================================================
// CONTROLADOR DEL PANEL DE OFICINA (MVC - CONTROLLER)
// Citas (validar, asignar mecánico), clientes, vehículos y facturación.
// =========================================================================

window.MotorFixControllers = window.MotorFixControllers || {};

window.MotorFixControllers.oficina = function () {
    // ================================================================ CITAS
    const formCita = document.getElementById('formCita');
    const abrirTrabajo = configurarModalTrabajo(() => { cargarCitas(); cargarPendientes(); });

    const tablaCitas = crearTabla({
        tbodyId: 'tablaCitas',
        servicio: 'cita_sw.php',
        buscadorId: 'buscarCitas',
        filtroId: 'filtroCitas',
        vacio: 'No hay citas.',
        fila: c => {
            const acciones = c.id_factura
                ? '<small>Facturada</small>'
                : botonAccion('gestionar', c.id_cita, 'Gestionar') +
                  (admiteParteTrabajo(c) ? botonAccion('trabajo', c.id_cita, 'Parte', '') : '') +
                  botonAccion('borrar', c.id_cita, 'Borrar', 'btn-danger');
            return `
                <tr>
                    <td class="nowrap">${formatearFecha(c.fecha_cita)}</td>
                    <td>${escapeHtml(c.cliente)}<small>${escapeHtml(c.matricula)} · ${escapeHtml(c.marca)} ${escapeHtml(c.modelo)}</small></td>
                    <td>${escapeHtml(c.motivo)}</td>
                    <td>${escapeHtml(c.mecanico || 'Sin asignar')}</td>
                    <td>${badgeEstado(c.estado)}</td>
                    <td><div class="actions-row">${acciones}</div></td>
                </tr>`;
        },
        acciones: {
            gestionar: id => abrirCita(tablaCitas.buscar('id_cita', id)),
            trabajo: id => abrirTrabajo(tablaCitas.buscar('id_cita', id)),
            borrar: borrarCita
        },
        detalle: c => detalleCita(c, c.id_factura ? [] : [
            { texto: 'Gestionar', onClick: () => abrirCita(c) },
            ...(admiteParteTrabajo(c) ? [{ texto: 'Parte de trabajo', onClick: () => abrirTrabajo(c) }] : []),
            { texto: 'Eliminar', clase: 'btn btn-danger', onClick: () => borrarCita(c.id_cita) }
        ])
    });

    async function borrarCita(id) {
        if (!await confirmar('¿Eliminar esta cita definitivamente?', 'Eliminar', { titulo: 'Eliminar cita' })) return;
        const respuesta = await peticionSW('cita_sw.php', 'delete', { id_cita: id });
        mostrarRespuesta(respuesta);
        if (respuesta.success) cargarCitas();
    }

    function cargarCitas() {
        tablaCitas.recargar();
    }

    /** Abre el modal de cita: vacío para crear o con datos para validar/asignar */
    function abrirCita(cita = null) {
        formCita.reset();
        formCita.elements.id_cita.value = '';
        if (cita) rellenarFormulario(formCita, { ...cita, id_mecanico: cita.id_mecanico ?? '' });
        // Al editar no se cambia el vehículo; el estado solo se gestiona en citas ya creadas
        formCita.elements.id_vehiculo.disabled = Boolean(cita);
        document.getElementById('grupoEstadoCita').classList.toggle('hidden', !cita);
        document.getElementById('modalCitaTitulo').textContent = cita ? 'Gestionar cita' : 'Nueva cita';
        abrirModal('modalCita');
    }

    document.getElementById('btnNuevaCita').addEventListener('click', () => abrirCita());
    document.getElementById('btnGuardarCita').addEventListener('click', async () => {
        if (!formularioValido(formCita)) return;
        const datos = leerFormulario(formCita);
        const respuesta = await peticionSW('cita_sw.php', datos.id_cita ? 'update' : 'insert', datos);
        mostrarRespuesta(respuesta);
        if (respuesta.success) {
            cerrarModal('modalCita');
            cargarCitas();
            cargarPendientes();
        }
    });

    async function cargarMecanicos() {
        const respuesta = await peticionSW('usuario_sw.php', 'mecanicos');
        if (respuesta.success) {
            rellenarSelect(formCita.elements.id_mecanico, respuesta.data, m => m.id_usuario, m => m.username, 'Sin asignar');
        }
    }

    // ============================================================= CLIENTES
    const formCliente = document.getElementById('formCliente');

    const tablaClientes = crearTabla({
        tbodyId: 'tablaClientes',
        servicio: 'cliente_sw.php',
        buscadorId: 'buscarClientes',
        vacio: 'No hay clientes.',
        fila: c => `
            <tr>
                <td><strong>${escapeHtml(c.dni)}</strong></td>
                <td>${escapeHtml(c.nombre)} ${escapeHtml(c.apellidos)}<small>${escapeHtml(c.direccion || '')}</small></td>
                <td>${escapeHtml(c.email)}<small>${escapeHtml(c.telefono)}</small></td>
                <td class="num">${c.num_vehiculos}</td>
                <td><div class="actions-row">${botonAccion('editar', c.id_cliente, 'Editar')}${botonAccion('borrar', c.id_cliente, 'Borrar', 'btn-danger')}</div></td>
            </tr>`,
        acciones: {
            editar: id => abrirCliente(tablaClientes.buscar('id_cliente', id)),
            borrar: borrarCliente
        },
        detalle: c => ({
            titulo: `${c.nombre} ${c.apellidos}`,
            subtitulo: 'Ficha del cliente',
            badges: [`<span class="badge badge-info">${c.num_vehiculos} vehículo(s)</span>`],
            campos: [
                { etiqueta: 'DNI / NIE', valor: c.dni, destacado: true },
                { etiqueta: 'Teléfono', valor: c.telefono },
                { etiqueta: 'Email', valor: c.email },
                { etiqueta: 'Usuario', valor: c.username },
                { etiqueta: 'Dirección', valor: c.direccion, completo: true }
            ],
            acciones: [
                { texto: 'Editar', onClick: () => abrirCliente(c) },
                { texto: 'Eliminar', clase: 'btn btn-danger', onClick: () => borrarCliente(c.id_cliente) }
            ]
        })
    });

    async function borrarCliente(id) {
        if (!await confirmar('Se eliminará el cliente, su cuenta, sus vehículos y sus citas.', 'Eliminar',
            { titulo: 'Eliminar cliente', detalle: 'Esta acción no se puede deshacer.' })) return;
        const respuesta = await peticionSW('cliente_sw.php', 'delete', { id_cliente: id });
        mostrarRespuesta(respuesta);
        if (respuesta.success) { cargarClientes(); cargarVehiculos(); cargarCitas(); }
    }

    function cargarClientes() {
        tablaClientes.recargar();
        cargarSelectClientes();
    }

    /** Desplegable "Propietario" del modal de vehículo: todos los clientes, sin paginar */
    async function cargarSelectClientes() {
        const respuesta = await peticionSW('cliente_sw.php', 'get');
        if (respuesta.success) {
            rellenarSelect(document.getElementById('vehCliente'), respuesta.data,
                c => c.id_cliente, c => `${c.nombre} ${c.apellidos} (${c.dni})`);
        }
    }

    function abrirCliente(cliente = null) {
        formCliente.reset();
        formCliente.elements.id_cliente.value = '';
        if (cliente) rellenarFormulario(formCliente, cliente);
        // Los datos de la cuenta (usuario, email, contraseña) solo se piden en el alta
        const grupoCuenta = document.getElementById('grupoCuentaCliente');
        grupoCuenta.classList.toggle('hidden', Boolean(cliente));
        grupoCuenta.querySelectorAll('input').forEach(i => i.disabled = Boolean(cliente));
        document.getElementById('modalClienteTitulo').textContent = cliente ? 'Editar cliente' : 'Nuevo cliente';
        abrirModal('modalCliente');
    }

    document.getElementById('btnNuevoCliente').addEventListener('click', () => abrirCliente());
    document.getElementById('btnGuardarCliente').addEventListener('click', async () => {
        if (!formularioValido(formCliente)) return;
        const datos = leerFormulario(formCliente);
        if (datos.id_cliente) { delete datos.email; delete datos.password; }

        const error = validarDatosCliente(datos);
        if (error) return mostrarToast(error, false);

        const respuesta = await peticionSW('cliente_sw.php', datos.id_cliente ? 'update' : 'insert', datos);
        mostrarRespuesta(respuesta);
        if (respuesta.success) {
            cerrarModal('modalCliente');
            cargarClientes();
            cargarCitas(); // el nombre del cliente aparece en las citas
        }
    });

    // ============================================================ VEHÍCULOS
    const abrirVehiculo = configurarModalVehiculo(() => { cargarVehiculos(); cargarClientes(); });

    const tablaVehiculos = crearTabla({
        tbodyId: 'tablaVehiculos',
        servicio: 'vehiculo_sw.php',
        buscadorId: 'buscarVehiculos',
        vacio: 'No hay vehículos.',
        fila: v => `
            <tr>
                <td><strong>${escapeHtml(v.matricula)}</strong></td>
                <td>${celdaVehiculo(v)}</td>
                <td>${escapeHtml(v.propietario)}</td>
                <td>${escapeHtml(v.combustible)}</td>
                <td class="num">${Number(v.kilometraje).toLocaleString('es-ES')} km</td>
                <td><div class="actions-row">${botonAccion('editar', v.id_vehiculo, 'Editar')}${botonAccion('borrar', v.id_vehiculo, 'Borrar', 'btn-danger')}</div></td>
            </tr>`,
        acciones: {
            editar: id => abrirVehiculo(tablaVehiculos.buscar('id_vehiculo', id)),
            borrar: borrarVehiculo
        },
        detalle: v => detalleVehiculo(v, [
            { texto: 'Editar', onClick: () => abrirVehiculo(v) },
            { texto: 'Eliminar', clase: 'btn btn-danger', onClick: () => borrarVehiculo(v.id_vehiculo) }
        ])
    });

    async function borrarVehiculo(id) {
        if (!await confirmar('¿Eliminar este vehículo y su historial de citas?', 'Eliminar', { titulo: 'Eliminar vehículo' })) return;
        const respuesta = await peticionSW('vehiculo_sw.php', 'delete', { id_vehiculo: id });
        mostrarRespuesta(respuesta);
        if (respuesta.success) { cargarVehiculos(); cargarClientes(); cargarCitas(); }
    }

    function cargarVehiculos() {
        tablaVehiculos.recargar();
        cargarSelectVehiculos();
    }

    /** Desplegable "Vehículo" del modal de cita: todos los vehículos, sin paginar */
    async function cargarSelectVehiculos() {
        const respuesta = await peticionSW('vehiculo_sw.php', 'get');
        if (respuesta.success) {
            rellenarSelect(formCita.elements.id_vehiculo, respuesta.data,
                v => v.id_vehiculo, v => `${v.matricula} - ${v.marca} ${v.modelo} (${v.propietario})`);
        }
    }

    document.getElementById('btnNuevoVehiculo').addEventListener('click', () => abrirVehiculo());

    // =========================================================== FACTURACIÓN
    const tablaPendientes = crearTabla({
        tbodyId: 'tablaPendientes',
        servicio: 'factura_sw.php',
        action: 'pendientes',
        porPagina: 5,
        vacio: 'No hay trabajos finalizados pendientes de facturar.',
        fila: c => `
            <tr>
                <td>#${c.id_cita}<small>${formatearFecha(c.fecha_cita)}</small></td>
                <td>${escapeHtml(c.cliente)}<small>${escapeHtml(c.matricula)} · ${escapeHtml(c.motivo)}</small></td>
                <td class="num">${Number(c.horas_trabajo).toLocaleString('es-ES')} h</td>
                <td>${celdaMateriales(c.materiales_usados, formatearEuro(c.coste_materiales))}</td>
                <td class="num"><strong>${formatearEuro(c.total)}</strong></td>
                <td>${botonAccion('generar', c.id_cita, 'Generar factura', '')}</td>
            </tr>`,
        acciones: { generar: generarFactura },
        detalle: c => detalleCita(c, [{ texto: 'Generar factura', onClick: () => generarFactura(c.id_cita) }])
    });

    async function generarFactura(id) {
        const respuesta = await peticionSW('factura_sw.php', 'generar', { id_cita: id });
        mostrarRespuesta(respuesta);
        if (respuesta.success) { cargarPendientes(); cargarFacturas(); cargarCitas(); }
    }

    function cargarPendientes() {
        tablaPendientes.recargar();
    }

    const tablaFacturas = crearTabla({
        tbodyId: 'tablaFacturas',
        servicio: 'factura_sw.php',
        buscadorId: 'buscarFacturas',
        filtroId: 'filtroFacturas',
        campoFiltro: 'pagada',
        vacio: 'No hay facturas.',
        fila: f => `
            <tr>
                <td><strong>${escapeHtml(f.numero_factura)}</strong></td>
                <td class="nowrap">${formatearFecha(f.fecha_emision)}</td>
                <td>${escapeHtml(f.cliente)}<small>${escapeHtml(f.matricula)}</small></td>
                <td class="num">${formatearEuro(f.subtotal)}<small>M.O. ${formatearEuro(f.importe_mano_obra)} · Rep. ${formatearEuro(f.importe_repuestos)}</small></td>
                <td class="num">${formatearEuro(f.iva)}</td>
                <td class="num"><strong>${formatearEuro(f.total)}</strong></td>
                <td>${badgePagada(f.pagada)}</td>
                <td>${Number(f.pagada)
                    ? botonAccion('pendiente', f.id_factura, 'Marcar pendiente')
                    : botonAccion('pagar', f.id_factura, 'Marcar pagada', '')}</td>
            </tr>`,
        acciones: {
            pagar: id => cambiarPago(id, true),
            pendiente: id => cambiarPago(id, false)
        },
        detalle: f => detalleFactura(f, [Number(f.pagada)
            ? { texto: 'Marcar pendiente', clase: 'btn btn-secondary', onClick: () => cambiarPago(f.id_factura, false) }
            : { texto: 'Marcar pagada', onClick: () => cambiarPago(f.id_factura, true) }])
    });

    async function cambiarPago(id, pagada) {
        const respuesta = await peticionSW('factura_sw.php', 'pagar', { id_factura: id, pagada });
        mostrarRespuesta(respuesta);
        if (respuesta.success) cargarFacturas();
    }

    function cargarFacturas() {
        tablaFacturas.recargar();
    }

    // Carga inicial de los desplegables (cada tabla ya pidió su primera página al crearse)
    cargarMecanicos();
    cargarSelectClientes();
    cargarSelectVehiculos();
};
