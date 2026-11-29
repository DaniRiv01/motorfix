// =========================================================================
// CONTROLADOR DEL PANEL DE ADMINISTRACIÓN (MVC - CONTROLLER)
// Métricas y gestión de usuarios / asignación de roles.
// =========================================================================

window.MotorFixControllers = window.MotorFixControllers || {};

window.MotorFixControllers.admin = function () {
    const NOMBRES_ROL = { admin: 'Administrador', oficina: 'Oficina', mecanico: 'Mecánico', cliente: 'Cliente' };
    const idPropio = obtenerUsuario().id_usuario;

    // ============================================================ MÉTRICAS
    const contenedorMetricas = document.getElementById('metricas');

    async function cargarMetricas() {
        // Tarjetas esqueleto solo la primera vez; al refrescar se mantienen los valores anteriores
        if (!contenedorMetricas.children.length) mostrarSkeletonMetricas(contenedorMetricas, 7);
        const respuesta = await peticionSW('usuario_sw.php', 'metricas', {}, {}, true);
        if (!respuesta.success) return mostrarRespuesta(respuesta);
        const m = respuesta.data;
        const tarjetas = [
            ['Usuarios activos', m.usuarios, 'Cuentas que pueden entrar'],
            ['Clientes', m.clientes, 'Fichas de cliente'],
            ['Vehículos', m.vehiculos, 'Flota registrada'],
            ['Citas activas', m.citas_activas, 'Confirmadas o en proceso'],
            ['Citas por validar', m.citas_pendientes, 'Solicitudes pendientes'],
            ['Total facturado', formatearEuro(m.facturado), 'Facturas emitidas'],
            ['Pendiente de cobro', formatearEuro(m.pendiente_cobro), 'Facturas sin pagar']
        ];
        contenedorMetricas.innerHTML = tarjetas.map(([etiqueta, valor, sub]) => `
            <div class="metric-card">
                <span class="metric-label">${etiqueta}</span>
                <strong class="metric-value">${valor}</strong>
                <span class="metric-sub">${sub}</span>
            </div>`).join('');
    }

    // ============================================================ USUARIOS
    const tabla = crearTabla({
        tbodyId: 'tablaUsuarios',
        servicio: 'usuario_sw.php',
        buscadorId: 'buscarUsuarios',
        filtroId: 'filtroRol',
        campoFiltro: 'rol',
        vacio: 'No hay usuarios.',
        fila: u => `
            <tr>
                <td><strong>${escapeHtml(u.username)}</strong></td>
                <td>${escapeHtml(u.email)}</td>
                <td>${NOMBRES_ROL[u.rol]}</td>
                <td>${Number(u.activo) ? '<span class="badge badge-success">Activo</span>' : '<span class="badge badge-danger">Inactivo</span>'}</td>
                <td>${formatearFecha(u.created_at).slice(0, 10)}</td>
                <td><div class="actions-row">${u.id_usuario === idPropio ? '<small>Tu cuenta</small>'
                    : botonAccion('editar', u.id_usuario, 'Editar') + botonAccion('borrar', u.id_usuario, 'Borrar', 'btn-danger')}</div></td>
            </tr>`,
        acciones: {
            editar: id => abrirEdicion(tabla.buscar('id_usuario', id)),
            borrar: borrarUsuario
        },
        detalle: u => ({
            titulo: u.username,
            subtitulo: 'Ficha de usuario',
            badges: [`<span class="badge badge-info">${NOMBRES_ROL[u.rol]}</span>`,
                Number(u.activo) ? '<span class="badge badge-success">Activo</span>' : '<span class="badge badge-danger">Inactivo</span>'],
            campos: [
                { etiqueta: 'Email', valor: u.email, destacado: true },
                { etiqueta: 'Rol', valor: NOMBRES_ROL[u.rol] },
                { etiqueta: 'Alta', valor: formatearFecha(u.created_at) }
            ],
            acciones: u.id_usuario === idPropio ? [] : [
                { texto: 'Editar', onClick: () => abrirEdicion(u) },
                { texto: 'Eliminar', clase: 'btn btn-danger', onClick: () => borrarUsuario(u.id_usuario) }
            ]
        })
    });

    async function borrarUsuario(id) {
        if (!await confirmar('Si es un cliente se borrarán también sus vehículos, citas y facturas.', 'Eliminar', { titulo: 'Eliminar usuario' })) return;
        const respuesta = await peticionSW('usuario_sw.php', 'delete', { id_usuario: id });
        mostrarRespuesta(respuesta);
        if (respuesta.success) { cargarUsuarios(); cargarMetricas(); }
    }

    function cargarUsuarios() {
        tabla.recargar();
    }

    // Edición: rol y activo
    const formEditar = document.getElementById('formEditarUsuario');

    function abrirEdicion(usuario) {
        rellenarFormulario(formEditar, usuario);
        // Un cliente no puede pasar a empleado ni al revés: se bloquea el selector
        const esCliente = usuario.rol === 'cliente';
        formEditar.elements.rol.disabled = esCliente;
        formEditar.querySelector('option[value="cliente"]').hidden = !esCliente;
        document.getElementById('editarUsuarioNombre').textContent = `${usuario.username} (${usuario.email})`;
        abrirModal('modalEditarUsuario');
    }

    document.getElementById('btnGuardarUsuario').addEventListener('click', async () => {
        const respuesta = await peticionSW('usuario_sw.php', 'update', leerFormulario(formEditar));
        mostrarRespuesta(respuesta);
        if (respuesta.success) {
            cerrarModal('modalEditarUsuario');
            cargarUsuarios();
            cargarMetricas();
        }
    });

    // Alta de empleados
    const formNuevo = document.getElementById('formNuevoUsuario');

    document.getElementById('btnNuevoUsuario').addEventListener('click', () => {
        formNuevo.reset();
        abrirModal('modalNuevoUsuario');
    });

    document.getElementById('btnCrearUsuario').addEventListener('click', async () => {
        if (!formularioValido(formNuevo)) return;
        const respuesta = await peticionSW('usuario_sw.php', 'insert', leerFormulario(formNuevo));
        mostrarRespuesta(respuesta);
        if (respuesta.success) {
            cerrarModal('modalNuevoUsuario');
            cargarUsuarios();
            cargarMetricas();
        }
    });

    cargarMetricas();
};
