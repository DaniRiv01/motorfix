// =========================================================================
// COMPONENTE DE VISTA: PANEL DE MECÁNICO (MVC - VIEW)
// Hoja de trabajo e imputación de horas y materiales.
// =========================================================================

window.MotorFixComponents = window.MotorFixComponents || {};

window.MotorFixComponents.mecanico = {
    id: 'mecanico',
    title: 'MotorFix - Panel de Mecánico',
    roleLabel: 'Panel de Mecánico',

    renderSlot() {
        return `
            <div class="auth-wrapper cliente-wrapper">
                <div class="auth-slider">
                    <div class="cliente-track track-1">
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Mi hoja de trabajo', null, 'Nuevo', plantillaBuscador('buscarTrabajos', 'Buscar por matrícula, cliente o motivo...', 'filtroTrabajos', [
                                ['', 'Estado: Todos'], ['confirmada', 'Confirmada'], ['en_proceso', 'En proceso'], ['finalizada', 'Finalizada']
                            ]))}
                            ${plantillaTabla('tablaTrabajos', ['Fecha', 'Vehículo', 'Cliente', 'Motivo', 'Horas', 'Estado', 'Acciones'])}
                        </section>
                    </div>
                </div>
            </div>`;
    },

    renderModals() {
        return this.modalTrabajo();
    },

    /**
     * Parte de trabajo: estado, horas y materiales, con el desglose de importes en vivo.
     * También lo usa la oficina.
     */
    modalTrabajo() {
        return plantillaModal('modalTrabajo', 'Parte de trabajo', `
            <form id="formTrabajo">
                <input type="hidden" name="id_cita">
                <p id="trabajoResumen" class="auth-info-modal-text"></p>
                <div class="form-grid">
                    <div class="form-group">
                        <label for="trabajoEstado">Estado</label>
                        <select id="trabajoEstado" name="estado">
                            <option value="confirmada">Confirmada (sin empezar)</option>
                            <option value="en_proceso">En proceso</option>
                            <option value="finalizada">Finalizada</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="trabajoHoras">Horas de trabajo</label>
                        <input type="number" id="trabajoHoras" name="horas_trabajo" min="0" step="0.25" required>
                    </div>
                </div>
                <div class="form-group">
                    <label for="trabajoMateriales">Materiales / repuestos utilizados</label>
                    <textarea id="trabajoMateriales" name="materiales_usados" placeholder="Aceite 5W30, Filtro de aceite..."></textarea>
                </div>
                <div class="form-group">
                    <label for="trabajoCoste">Coste de materiales (€)</label>
                    <input type="number" id="trabajoCoste" name="coste_materiales" min="0" step="0.01" data-paso="5" required>
                </div>
                <div id="trabajoDesglose" class="invoice-preview-box"></div>
                <div class="actions-row">
                    <button type="button" class="btn btn-secondary" data-cerrar-modal>Cancelar</button>
                    <button type="button" id="btnGuardarTrabajo" class="btn">Guardar parte</button>
                </div>
            </form>`);
    }
};
