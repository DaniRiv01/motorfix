// =========================================================================
// COMPONENTE DE VISTA: PANEL DE CLIENTE (MVC - VIEW)
// Mis vehículos, mis citas (solicitud online) y mis facturas.
// =========================================================================

window.MotorFixComponents = window.MotorFixComponents || {};

window.MotorFixComponents.cliente = {
    id: 'cliente',
    title: 'MotorFix - Panel de Cliente',
    roleLabel: 'Panel de Cliente',

    renderSlot() {
        return `
            <div class="auth-wrapper cliente-wrapper">
                <div class="tabs tabs-3">
                    <button type="button" class="tab-btn">Mis Vehículos</button>
                    <button type="button" class="tab-btn">Mis Citas</button>
                    <button type="button" class="tab-btn">Mis Facturas</button>
                </div>
                <div class="auth-slider">
                    <div class="cliente-track track-3">
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Mis vehículos', 'btnNuevoVehiculo', 'Añadir vehículo', plantillaBuscador('buscarVehiculos', 'Buscar por matrícula, marca o modelo...'))}
                            ${plantillaTabla('tablaVehiculos', ['Matrícula', 'Vehículo', 'Combustible', 'Kilómetros', 'Color', 'Acciones'])}
                        </section>
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Estado de mis citas y reparaciones', 'btnNuevaCita', 'Solicitar cita', plantillaBuscador('buscarCitas', 'Buscar por vehículo o motivo...', 'filtroCitas', OPCIONES_ESTADO_CITA))}
                            ${plantillaTabla('tablaCitas', ['Fecha', 'Vehículo', 'Motivo', 'Mecánico', 'Estado', 'Acciones'])}
                        </section>
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Mis facturas', null, 'Nuevo', plantillaBuscador('buscarFacturas', 'Buscar por número, vehículo o fecha...', 'filtroFacturas', [['', 'Todas'], ['1', 'Pagadas'], ['0', 'Pendientes']]))}
                            ${plantillaTabla('tablaFacturas', ['Nº Factura', 'Fecha', 'Vehículo', 'Mano de obra', 'Repuestos', 'Subtotal', 'IVA 21%', 'Total', 'Estado'])}
                        </section>
                    </div>
                </div>
            </div>`;
    },

    renderModals() {
        return this.modalVehiculo(false) + plantillaModal('modalCita', 'Solicitar cita', `
            <form id="formCita">
                <div class="form-group">
                    <label for="citaVehiculo">Vehículo</label>
                    <select id="citaVehiculo" name="id_vehiculo" required></select>
                </div>
                <div class="form-group">
                    <label for="citaFecha">Fecha y hora deseada</label>
                    <input type="text" id="citaFecha" name="fecha_cita" required data-datetime-picker placeholder="Seleccione fecha y hora">
                </div>
                <div class="form-group">
                    <label for="citaMotivo">Motivo de la visita</label>
                    <textarea id="citaMotivo" name="motivo" required maxlength="255" placeholder="Describe el problema o el servicio que necesitas"></textarea>
                </div>
                <div class="actions-row">
                    <button type="button" class="btn btn-secondary" data-cerrar-modal>Cancelar</button>
                    <button type="button" id="btnGuardarCita" class="btn">Solicitar</button>
                </div>
            </form>`);
    },

    /**
     * Modal de alta/edición de vehículo. La oficina lo usa con selector de propietario.
     */
    modalVehiculo(conPropietario) {
        const propietario = conPropietario ? `
            <div class="form-group">
                <label for="vehCliente">Propietario</label>
                <select id="vehCliente" name="id_cliente" required></select>
            </div>` : '';
        return plantillaModal('modalVehiculo', 'Vehículo', `
            <form id="formVehiculo">
                <input type="hidden" name="id_vehiculo">
                ${propietario}
                <div class="form-grid">
                    <div class="form-group">
                        <label for="vehMatricula">Matrícula</label>
                        <input type="text" id="vehMatricula" name="matricula" required placeholder="1234ABC">
                    </div>
                    <div class="form-group">
                        <label for="vehAnio">Año</label>
                        <input type="text" id="vehAnio" name="anio" required inputmode="numeric" maxlength="4" pattern="(19[5-9][0-9]|20[0-3][0-9])"
                               placeholder="${new Date().getFullYear()}" data-year-picker data-min="1950" data-max="${new Date().getFullYear() + 1}">
                    </div>
                    <div class="form-group">
                        <label for="vehMarca">Marca</label>
                        <input type="text" id="vehMarca" name="marca" required>
                    </div>
                    <div class="form-group">
                        <label for="vehModelo">Modelo</label>
                        <input type="text" id="vehModelo" name="modelo" required>
                    </div>
                    <div class="form-group">
                        <label for="vehKm">Kilómetros</label>
                        <input type="number" id="vehKm" name="kilometraje" min="0" value="0" data-paso="1000">
                    </div>
                    <div class="form-group">
                        <label for="vehCombustible">Combustible</label>
                        <select id="vehCombustible" name="combustible">
                            <option>Gasolina</option><option>Diésel</option><option>Híbrido</option><option>Eléctrico</option><option>GLP</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="vehColor">Color</label>
                        <input type="text" id="vehColor" name="color" value="#FFFFFF" data-color-picker>
                    </div>
                </div>
                <div class="actions-row">
                    <button type="button" class="btn btn-secondary" data-cerrar-modal>Cancelar</button>
                    <button type="button" id="btnGuardarVehiculo" class="btn">Guardar</button>
                </div>
            </form>`);
    }
};
