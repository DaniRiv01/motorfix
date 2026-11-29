// =========================================================================
// CONTROLADOR DEL PANEL DE CLIENTE (MVC - CONTROLLER)
// =========================================================================

window.MotorFixControllers = window.MotorFixControllers || {};

/**
 * Prepara el modal de vehículo (lo comparten cliente y oficina).
 * Devuelve la función que lo abre: vacío para alta o con un vehículo para editar.
 */
function configurarModalVehiculo(alGuardar) {
    const form = document.getElementById('formVehiculo');

    document.getElementById('btnGuardarVehiculo').addEventListener('click', async () => {
        if (!formularioValido(form)) return;
        const datos = leerFormulario(form);
        if (!validarMatricula(datos.matricula)) {
            mostrarToast('La matrícula no es válida (ej. 1234ABC).', false);
            return;
        }
        const respuesta = await peticionSW('vehiculo_sw.php', datos.id_vehiculo ? 'update' : 'insert', datos);
        mostrarRespuesta(respuesta);
        if (respuesta.success) {
            cerrarModal('modalVehiculo');
            alGuardar();
        }
    });

    return function abrir(vehiculo = null) {
        form.reset();
        form.elements.id_vehiculo.value = '';
        if (vehiculo) rellenarFormulario(form, vehiculo);
        document.getElementById('modalVehiculoTitulo').textContent = vehiculo ? 'Editar vehículo' : 'Nuevo vehículo';
        abrirModal('modalVehiculo');
    };
}

/** Ficha de detalle de un vehículo */
function detalleVehiculo(v, acciones = []) {
    return {
        titulo: `${v.marca} ${v.modelo}`,
        subtitulo: 'Ficha del vehículo',
        badges: [`<span class="badge badge-info">${escapeHtml(v.matricula)}</span>`],
        campos: [
            { etiqueta: 'Matrícula', valor: v.matricula, destacado: true },
            { etiqueta: 'Año', valor: v.anio },
            { etiqueta: 'Combustible', valor: v.combustible },
            { etiqueta: 'Kilómetros', valor: Number(v.kilometraje).toLocaleString('es-ES') + ' km' },
            { etiqueta: 'Color', html: celdaColor(v.color) },
            ...(v.propietario ? [{ etiqueta: 'Propietario', valor: v.propietario }] : [])
        ],
        acciones
    };
}

/** Ficha de detalle de una cita con su parte de trabajo */
function detalleCita(c, acciones = []) {
    return {
        titulo: c.motivo,
        subtitulo: `Cita #${c.id_cita} · ${formatearFecha(c.fecha_cita)}`,
        badges: [badgeEstado(c.estado), ...(c.id_factura ? ['<span class="badge badge-success">Facturada</span>'] : [])],
        campos: [
            { etiqueta: 'Vehículo', valor: `${c.matricula} · ${c.marca} ${c.modelo}`, destacado: true },
            ...(c.cliente ? [{ etiqueta: 'Cliente', valor: c.cliente }] : []),
            { etiqueta: 'Mecánico', valor: c.mecanico || 'Sin asignar' },
            { etiqueta: 'Horas de trabajo', valor: Number(c.horas_trabajo).toLocaleString('es-ES') + ' h' },
            { etiqueta: 'Coste de materiales', valor: formatearEuro(c.coste_materiales) },
            { etiqueta: 'Materiales', html: celdaMateriales(c.materiales_usados), completo: true }
        ],
        acciones
    };
}

/** Celdas comunes de vehículo */
function celdaVehiculo(v) {
    return `${escapeHtml(v.marca)} ${escapeHtml(v.modelo)}<small>${v.anio ?? escapeHtml(v.matricula)}</small>`;
}

/** Ficha de detalle de una factura con el desglose de importes */
function detalleFactura(f, acciones = []) {
    return {
        titulo: f.numero_factura,
        subtitulo: 'Factura · ' + formatearFecha(f.fecha_emision),
        badges: [badgePagada(f.pagada)],
        campos: [
            ...(f.cliente ? [{ etiqueta: 'Cliente', valor: f.cliente }] : []),
            { etiqueta: 'Vehículo', valor: f.matricula },
            { etiqueta: 'Trabajo', valor: f.motivo, completo: true },
            { etiqueta: 'Mano de obra', valor: formatearEuro(f.importe_mano_obra) },
            { etiqueta: 'Repuestos', valor: formatearEuro(f.importe_repuestos) },
            { etiqueta: 'Subtotal', valor: formatearEuro(f.subtotal) },
            { etiqueta: 'IVA 21%', valor: formatearEuro(f.iva) },
            { etiqueta: 'Total', valor: formatearEuro(f.total), destacado: true }
        ],
        acciones
    };
}

window.MotorFixControllers.cliente = function () {
    // ------------------------------------------------------------ Vehículos
    const abrirVehiculo = configurarModalVehiculo(() => { tablaVehiculos.recargar(); cargarSelectVehiculos(); });

    const tablaVehiculos = crearTabla({
        tbodyId: 'tablaVehiculos',
        servicio: 'vehiculo_sw.php',
        buscadorId: 'buscarVehiculos',
        vacio: 'Aún no tienes vehículos. Pulsa + para registrar el primero.',
        fila: v => `
            <tr>
                <td><strong>${escapeHtml(v.matricula)}</strong></td>
                <td>${celdaVehiculo(v)}</td>
                <td>${escapeHtml(v.combustible)}</td>
                <td class="num">${Number(v.kilometraje).toLocaleString('es-ES')} km</td>
                <td>${celdaColor(v.color)}</td>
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
        if (respuesta.success) { tablaVehiculos.recargar(); cargarSelectVehiculos(); }
    }

    /** Desplegable de "Solicitar cita": todos los vehículos del cliente, sin paginar */
    const selectVehiculo = document.getElementById('citaVehiculo');
    async function cargarSelectVehiculos() {
        const respuesta = await peticionSW('vehiculo_sw.php', 'get');
        if (respuesta.success) {
            rellenarSelect(selectVehiculo, respuesta.data, v => v.id_vehiculo, v => `${v.matricula} - ${v.marca} ${v.modelo}`);
        }
    }

    document.getElementById('btnNuevoVehiculo').addEventListener('click', () => abrirVehiculo());

    // ---------------------------------------------------------------- Citas
    const tablaCitas = crearTabla({
        tbodyId: 'tablaCitas',
        servicio: 'cita_sw.php',
        buscadorId: 'buscarCitas',
        filtroId: 'filtroCitas',
        vacio: 'No tienes citas. Pulsa + para solicitar una.',
        fila: c => `
            <tr>
                <td class="nowrap">${formatearFecha(c.fecha_cita)}</td>
                <td><strong>${escapeHtml(c.matricula)}</strong><small>${escapeHtml(c.marca)} ${escapeHtml(c.modelo)}</small></td>
                <td>${escapeHtml(c.motivo)}${c.materiales_usados ? celdaMateriales(c.materiales_usados) : ''}</td>
                <td>${escapeHtml(c.mecanico || 'Sin asignar')}</td>
                <td>${badgeEstado(c.estado)}</td>
                <td>${['pendiente', 'confirmada'].includes(c.estado) ? botonAccion('cancelar', c.id_cita, 'Cancelar', 'btn-danger') : ''}</td>
            </tr>`,
        acciones: { cancelar: cancelarCita },
        detalle: c => detalleCita(c, ['pendiente', 'confirmada'].includes(c.estado)
            ? [{ texto: 'Cancelar cita', clase: 'btn btn-danger', onClick: () => cancelarCita(c.id_cita) }] : [])
    });

    async function cancelarCita(id) {
        if (!await confirmar('¿Seguro que quieres cancelar esta cita?', 'Cancelar cita', { titulo: 'Cancelar cita' })) return;
        const respuesta = await peticionSW('cita_sw.php', 'cancelar', { id_cita: id });
        mostrarRespuesta(respuesta);
        if (respuesta.success) tablaCitas.recargar();
    }

    const formCita = document.getElementById('formCita');
    document.getElementById('btnNuevaCita').addEventListener('click', () => {
        if (!selectVehiculo.options.length) {
            mostrarToast('Primero registra un vehículo.', false);
            return;
        }
        formCita.reset(); // el calendario no deja elegir días pasados
        abrirModal('modalCita');
    });

    document.getElementById('btnGuardarCita').addEventListener('click', async () => {
        if (!formularioValido(formCita)) return;
        const respuesta = await peticionSW('cita_sw.php', 'insert', leerFormulario(formCita));
        mostrarRespuesta(respuesta);
        if (respuesta.success) {
            cerrarModal('modalCita');
            tablaCitas.recargar();
        }
    });

    // ------------------------------------------------------------- Facturas
    crearTabla({
        tbodyId: 'tablaFacturas',
        servicio: 'factura_sw.php',
        buscadorId: 'buscarFacturas',
        filtroId: 'filtroFacturas',
        campoFiltro: 'pagada',
        vacio: 'Todavía no tienes facturas.',
        fila: f => `
            <tr>
                <td><strong>${escapeHtml(f.numero_factura)}</strong></td>
                <td class="nowrap">${formatearFecha(f.fecha_emision)}</td>
                <td>${escapeHtml(f.matricula)}<small>${escapeHtml(f.motivo)}</small></td>
                <td class="num">${formatearEuro(f.importe_mano_obra)}</td>
                <td class="num">${formatearEuro(f.importe_repuestos)}</td>
                <td class="num">${formatearEuro(f.subtotal)}</td>
                <td class="num">${formatearEuro(f.iva)}</td>
                <td class="num"><strong>${formatearEuro(f.total)}</strong></td>
                <td>${badgePagada(f.pagada)}</td>
            </tr>`,
        detalle: detalleFactura
    });

    cargarSelectVehiculos();
};
