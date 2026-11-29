// =========================================================================
// CONTROLADOR DEL PANEL DE MECÁNICO (MVC - CONTROLLER)
// =========================================================================

window.MotorFixControllers = window.MotorFixControllers || {};

const IVA = 0.21;

/**
 * Prepara el modal del parte de trabajo (lo comparten mecánico y oficina).
 * Devuelve la función que lo abre para una cita.
 */
function configurarModalTrabajo(alGuardar) {
    const form = document.getElementById('formTrabajo');
    const desglose = document.getElementById('trabajoDesglose');
    let costeHora = 45;

    // Calcula en vivo lo que costará la factura mientras se rellenan horas y materiales
    function actualizarDesglose() {
        const manoObra = (parseFloat(form.elements.horas_trabajo.value) || 0) * costeHora;
        const repuestos = parseFloat(form.elements.coste_materiales.value) || 0;
        const subtotal = manoObra + repuestos;
        desglose.innerHTML = `
            <div class="invoice-preview-item"><span>Mano de obra (${formatearEuro(costeHora)}/h)</span><strong>${formatearEuro(manoObra)}</strong></div>
            <div class="invoice-preview-item"><span>Repuestos</span><strong>${formatearEuro(repuestos)}</strong></div>
            <div class="invoice-preview-item"><span>IVA 21%</span><strong>${formatearEuro(subtotal * IVA)}</strong></div>
            <div class="invoice-preview-item"><span>Total</span><strong>${formatearEuro(subtotal * (1 + IVA))}</strong></div>`;
    }
    form.addEventListener('input', actualizarDesglose);

    document.getElementById('btnGuardarTrabajo').addEventListener('click', async () => {
        if (!formularioValido(form)) return;
        const respuesta = await peticionSW('cita_sw.php', 'trabajo', leerFormulario(form));
        mostrarRespuesta(respuesta);
        if (respuesta.success) {
            cerrarModal('modalTrabajo');
            alGuardar();
        }
    });

    return function abrir(cita) {
        rellenarFormulario(form, cita);
        costeHora = Number(cita.coste_hora);
        document.getElementById('trabajoResumen').textContent =
            `${cita.matricula} · ${cita.marca} ${cita.modelo} — ${cita.motivo}`;
        actualizarDesglose();
        abrirModal('modalTrabajo');
    };
}

/** Puede registrarse trabajo en citas confirmadas, en proceso o finalizadas sin facturar */
function admiteParteTrabajo(cita) {
    return ['confirmada', 'en_proceso', 'finalizada'].includes(cita.estado) && !cita.id_factura;
}

window.MotorFixControllers.mecanico = function () {
    const abrirTrabajo = configurarModalTrabajo(() => tabla.recargar());

    const tabla = crearTabla({
        tbodyId: 'tablaTrabajos',
        servicio: 'cita_sw.php',
        // El servidor ordena la hoja: primero lo que está en curso, después lo pendiente de empezar
        filtrosFijos: { orden: 'trabajo' },
        buscadorId: 'buscarTrabajos',
        filtroId: 'filtroTrabajos',
        vacio: 'No tienes trabajos asignados.',
        fila: c => `
            <tr>
                <td class="nowrap">${formatearFecha(c.fecha_cita)}</td>
                <td><strong>${escapeHtml(c.matricula)}</strong><small>${escapeHtml(c.marca)} ${escapeHtml(c.modelo)}</small></td>
                <td>${escapeHtml(c.cliente)}</td>
                <td>${escapeHtml(c.motivo)}${c.materiales_usados ? celdaMateriales(c.materiales_usados) : ''}</td>
                <td class="num">${Number(c.horas_trabajo).toLocaleString('es-ES')} h</td>
                <td>${badgeEstado(c.estado)}</td>
                <td>${admiteParteTrabajo(c) ? botonAccion('trabajo', c.id_cita, 'Parte de trabajo', '') : (c.id_factura ? '<small>Facturada</small>' : '')}</td>
            </tr>`,
        acciones: {
            trabajo: id => abrirTrabajo(tabla.buscar('id_cita', id))
        },
        detalle: c => detalleCita(c, admiteParteTrabajo(c) ? [{ texto: 'Parte de trabajo', onClick: () => abrirTrabajo(c) }] : [])
    });
};
