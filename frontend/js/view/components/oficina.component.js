// =========================================================================
// COMPONENTE DE VISTA: PANEL DE OFICINA (MVC - VIEW)
// Gestión de citas, clientes, vehículos y facturación.
// =========================================================================

window.MotorFixComponents = window.MotorFixComponents || {};

window.MotorFixComponents.oficina = {
    id: 'oficina',
    title: 'MotorFix - Panel de Oficina',
    roleLabel: 'Panel de Oficina',

    renderSlot() {
        return `
            <div class="auth-wrapper cliente-wrapper">
                <div class="tabs tabs-4">
                    <button type="button" class="tab-btn">Citas</button>
                    <button type="button" class="tab-btn">Clientes</button>
                    <button type="button" class="tab-btn">Vehículos</button>
                    <button type="button" class="tab-btn">Facturación</button>
                </div>
                <div class="auth-slider">
                    <div class="cliente-track">
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Gestión de citas', 'btnNuevaCita', 'Nueva cita', plantillaBuscador('buscarCitas', 'Buscar por cliente, matrícula, motivo o mecánico...', 'filtroCitas', OPCIONES_ESTADO_CITA))}
                            ${plantillaTabla('tablaCitas', ['Fecha', 'Cliente / Vehículo', 'Motivo', 'Mecánico', 'Estado', 'Acciones'])}
                        </section>
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Clientes', 'btnNuevoCliente', 'Nuevo cliente', plantillaBuscador('buscarClientes', 'Buscar por DNI, nombre, email o teléfono...'))}
                            ${plantillaTabla('tablaClientes', ['DNI', 'Nombre', 'Contacto', 'Vehículos', 'Acciones'])}
                        </section>
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Vehículos', 'btnNuevoVehiculo', 'Nuevo vehículo', plantillaBuscador('buscarVehiculos', 'Buscar por matrícula, marca, modelo o propietario...'))}
                            ${plantillaTabla('tablaVehiculos', ['Matrícula', 'Vehículo', 'Propietario', 'Combustible', 'Kilómetros', 'Acciones'])}
                        </section>
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Pendientes de facturar')}
                            ${plantillaTabla('tablaPendientes', ['Cita', 'Cliente / Vehículo', 'Horas', 'Materiales', 'Total previsto', 'Acciones'], true)}
                            ${plantillaCabecera('Facturas emitidas', null, 'Nuevo', plantillaBuscador('buscarFacturas', 'Buscar por número, cliente o matrícula...', 'filtroFacturas', [['', 'Todas'], ['1', 'Pagadas'], ['0', 'Pendientes de cobro']]))}
                            ${plantillaTabla('tablaFacturas', ['Nº Factura', 'Fecha', 'Cliente / Vehículo', 'Subtotal', 'IVA 21%', 'Total', 'Estado', 'Acciones'])}
                        </section>
                    </div>
                </div>
            </div>`;
    },

    renderModals() {
        return MotorFixComponents.cliente.modalVehiculo(true) + MotorFixComponents.mecanico.modalTrabajo() +
            plantillaModal('modalCita', 'Cita', `
                <form id="formCita">
                    <input type="hidden" name="id_cita">
                    <div class="form-group">
                        <label for="citaVehiculo">Vehículo</label>
                        <select id="citaVehiculo" name="id_vehiculo" required></select>
                    </div>
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="citaFecha">Fecha y hora</label>
                            <input type="text" id="citaFecha" name="fecha_cita" required data-datetime-picker data-allow-past placeholder="Seleccione fecha y hora">
                        </div>
                        <div class="form-group" id="grupoEstadoCita">
                            <label for="citaEstado">Estado</label>
                            <select id="citaEstado" name="estado">
                                ${OPCIONES_ESTADO_CITA.slice(1).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="citaMecanico">Mecánico asignado</label>
                        <select id="citaMecanico" name="id_mecanico"></select>
                    </div>
                    <div class="form-group">
                        <label for="citaMotivo">Motivo</label>
                        <textarea id="citaMotivo" name="motivo" required maxlength="255"></textarea>
                    </div>
                    <div class="actions-row">
                        <button type="button" class="btn btn-secondary" data-cerrar-modal>Cancelar</button>
                        <button type="button" id="btnGuardarCita" class="btn">Guardar</button>
                    </div>
                </form>`) +
            plantillaModal('modalCliente', 'Cliente', `
                <form id="formCliente">
                    <input type="hidden" name="id_cliente">
                    <div class="form-grid" id="grupoCuentaCliente">
                        <div class="form-group">
                            <label for="cliUsername">Nombre de usuario</label>
                            <input type="text" id="cliUsername" name="username" required>
                        </div>
                        <div class="form-group">
                            <label for="cliEmail">Email</label>
                            <input type="email" id="cliEmail" name="email" required>
                        </div>
                        <div class="form-group">
                            <label for="cliPassword">Contraseña inicial</label>
                            <input type="password" id="cliPassword" name="password" required minlength="8">
                        </div>
                    </div>
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="cliDni">DNI / NIE</label>
                            <input type="text" id="cliDni" name="dni" required>
                        </div>
                        <div class="form-group">
                            <label for="cliTelefono">Teléfono</label>
                            <input type="tel" id="cliTelefono" name="telefono" required>
                        </div>
                        <div class="form-group">
                            <label for="cliNombre">Nombre</label>
                            <input type="text" id="cliNombre" name="nombre" required>
                        </div>
                        <div class="form-group">
                            <label for="cliApellidos">Apellidos</label>
                            <input type="text" id="cliApellidos" name="apellidos" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="cliDireccion">Dirección</label>
                        <input type="text" id="cliDireccion" name="direccion">
                    </div>
                    <div class="actions-row">
                        <button type="button" class="btn btn-secondary" data-cerrar-modal>Cancelar</button>
                        <button type="button" id="btnGuardarCliente" class="btn">Guardar</button>
                    </div>
                </form>`);
    }
};
