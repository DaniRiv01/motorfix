// =========================================================================
// COMPONENTE DE VISTA: PANEL DE ADMINISTRACIÓN (MVC - VIEW)
// Métricas del taller y gestión de usuarios (asignación de roles).
// =========================================================================

window.MotorFixComponents = window.MotorFixComponents || {};

window.MotorFixComponents.admin = {
    id: 'admin',
    title: 'MotorFix - Administración',
    roleLabel: 'Administrador',

    renderSlot() {
        return `
            <div class="auth-wrapper cliente-wrapper">
                <div class="tabs tabs-2">
                    <button type="button" class="tab-btn">Métricas</button>
                    <button type="button" class="tab-btn">Usuarios</button>
                </div>
                <div class="auth-slider">
                    <div class="cliente-track track-2">
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Resumen del taller')}
                            <div id="metricas" class="metrics-grid"></div>
                        </section>
                        <section class="card cliente-seccion">
                            ${plantillaCabecera('Usuarios del sistema', 'btnNuevoUsuario', 'Nuevo empleado', plantillaBuscador('buscarUsuarios', 'Buscar por usuario o email...', 'filtroRol', [
                                ['', 'Rol: Todos'], ['admin', 'Administrador'], ['oficina', 'Oficina'], ['mecanico', 'Mecánico'], ['cliente', 'Cliente']
                            ]))}
                            ${plantillaTabla('tablaUsuarios', ['Usuario', 'Email', 'Rol', 'Estado', 'Alta', 'Acciones'])}
                        </section>
                    </div>
                </div>
            </div>`;
    },

    renderModals() {
        const opcionesRol = '<option value="admin">Administrador</option><option value="oficina">Oficina</option><option value="mecanico">Mecánico</option>';
        return plantillaModal('modalNuevoUsuario', 'Nuevo empleado', `
                <form id="formNuevoUsuario">
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="usrUsername">Nombre de usuario</label>
                            <input type="text" id="usrUsername" name="username" required>
                        </div>
                        <div class="form-group">
                            <label for="usrEmail">Email</label>
                            <input type="email" id="usrEmail" name="email" required>
                        </div>
                        <div class="form-group">
                            <label for="usrPassword">Contraseña</label>
                            <input type="password" id="usrPassword" name="password" required minlength="8">
                        </div>
                        <div class="form-group">
                            <label for="usrRol">Rol</label>
                            <select id="usrRol" name="rol">${opcionesRol}</select>
                        </div>
                    </div>
                    <div class="actions-row">
                        <button type="button" class="btn btn-secondary" data-cerrar-modal>Cancelar</button>
                        <button type="button" id="btnCrearUsuario" class="btn">Crear</button>
                    </div>
                </form>`) +
            plantillaModal('modalEditarUsuario', 'Editar usuario', `
                <form id="formEditarUsuario">
                    <input type="hidden" name="id_usuario">
                    <p id="editarUsuarioNombre" class="auth-info-modal-text"></p>
                    <div class="form-group">
                        <label for="editRol">Rol</label>
                        <select id="editRol" name="rol">${opcionesRol}<option value="cliente">Cliente</option></select>
                    </div>
                    <label class="auth-check"><input type="checkbox" name="activo"> Cuenta activa</label>
                    <div class="actions-row">
                        <button type="button" class="btn btn-secondary" data-cerrar-modal>Cancelar</button>
                        <button type="button" id="btnGuardarUsuario" class="btn">Guardar</button>
                    </div>
                </form>`);
    }
};
