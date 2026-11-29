-- MotorFix - Base de datos del taller (MySQL / MariaDB)
-- 5 tablas: usuario, cliente, vehiculo, cita, factura
-- Contraseña de todos los usuarios de prueba: password
-- =========================================================================
SET NAMES utf8mb4;
DROP DATABASE IF EXISTS motorfix;
CREATE DATABASE motorfix CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE motorfix;

-- Usuarios del sistema (credenciales, rol y token de sesión auth_key)
CREATE TABLE usuario (
    id_usuario      INT AUTO_INCREMENT PRIMARY KEY,
    username        VARCHAR(50)  NOT NULL UNIQUE,
    email           VARCHAR(100) NOT NULL UNIQUE,
    password_hash   CHAR(60)     NOT NULL,               -- hash BCrypt (password_hash)
    rol             ENUM('admin','oficina','mecanico','cliente') NOT NULL DEFAULT 'cliente',
    auth_key        CHAR(64)     DEFAULT NULL UNIQUE,    -- token SHA-256 de sesión
    auth_key_expira DATETIME     DEFAULT NULL,           -- fecha de validez del token
    activo          TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Ficha de cliente (1:1 con usuario)
CREATE TABLE cliente (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT          NOT NULL UNIQUE,
    dni        VARCHAR(15)  NOT NULL UNIQUE,
    nombre     VARCHAR(80)  NOT NULL,
    apellidos  VARCHAR(120) NOT NULL,
    telefono   VARCHAR(20)  NOT NULL,
    direccion  VARCHAR(255) DEFAULT NULL,
    CONSTRAINT fk_cliente_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuario(id_usuario) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Vehículos (un cliente tiene N vehículos)
CREATE TABLE vehiculo (
    id_vehiculo INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente  INT         NOT NULL,
    matricula   VARCHAR(15) NOT NULL UNIQUE,
    marca       VARCHAR(60) NOT NULL,
    modelo      VARCHAR(80) NOT NULL,
    anio        INT         NOT NULL,
    kilometraje INT         NOT NULL DEFAULT 0,
    combustible ENUM('Gasolina','Diésel','Híbrido','Eléctrico','GLP') NOT NULL DEFAULT 'Gasolina',
    color       VARCHAR(15) NOT NULL DEFAULT '#FFFFFF',
    CONSTRAINT fk_vehiculo_cliente FOREIGN KEY (id_cliente)
        REFERENCES cliente(id_cliente) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Citas / órdenes de trabajo del taller
CREATE TABLE cita (
    id_cita           INT AUTO_INCREMENT PRIMARY KEY,
    id_vehiculo       INT          NOT NULL,
    id_mecanico       INT          DEFAULT NULL,
    fecha_solicitud   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_cita        DATETIME     NOT NULL,
    motivo            VARCHAR(255) NOT NULL,
    estado            ENUM('pendiente','confirmada','en_proceso','finalizada','cancelada') NOT NULL DEFAULT 'pendiente',
    horas_trabajo     DECIMAL(6,2)  NOT NULL DEFAULT 0.00,
    coste_hora        DECIMAL(8,2)  NOT NULL DEFAULT 45.00,
    materiales_usados TEXT          DEFAULT NULL,
    coste_materiales  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_cita_vehiculo FOREIGN KEY (id_vehiculo)
        REFERENCES vehiculo(id_vehiculo) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_cita_mecanico FOREIGN KEY (id_mecanico)
        REFERENCES usuario(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Facturas (1:1 con una cita finalizada)
CREATE TABLE factura (
    id_factura        INT AUTO_INCREMENT PRIMARY KEY,
    id_cita           INT          NOT NULL UNIQUE,
    numero_factura    VARCHAR(30)  NOT NULL UNIQUE,
    fecha_emision     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    importe_mano_obra DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    importe_repuestos DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    subtotal          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    iva               DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total             DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    pagada            TINYINT(1)    NOT NULL DEFAULT 0,
    CONSTRAINT fk_factura_cita FOREIGN KEY (id_cita)
        REFERENCES cita(id_cita) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Datos de prueba: usuarios
INSERT INTO usuario (id_usuario, username, email, password_hash, rol, activo) VALUES
(1, 'admin', 'admin@motorfix.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 1),
(2, 'recepcion', 'oficina@motorfix.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'oficina', 1),
(3, 'carlos_mec', 'carlos@motorfix.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mecanico', 1),
(4, 'laura_cli', 'laura@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(5, 'pedro_cli', 'pedro@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(6, 'super_admin', 'direccion@motorfix.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 1),
(7, 'Daniel', 'drivesivila@gmail.com', '$2y$10$sJ6S5phjWiJbjvqhrdy9weRZs.6Mi/Lq2Yq5Zwp/nY/3BNrmcjNVa', 'cliente', 1),
(8, 'Carmelo', 'carmelo@gmail.com', '$2y$10$GmWkqy3unvpnJfggX0laGuGWXD2pZJRN0pq7Fa.zvZg72iIqSNaru', 'mecanico', 1),
(9, 'marta_ofi', 'marta.ofi@motorfix.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'oficina', 1),
(10, 'jorge_ofi', 'jorge.ofi@motorfix.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'oficina', 0),
(11, 'javier_mec', 'javier.mec@motorfix.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mecanico', 1),
(12, 'miguel_mec', 'miguel.mec@motorfix.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mecanico', 1),
(13, 'sergio_mec', 'sergio.mec@motorfix.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mecanico', 0),
(14, 'ana_belen', 'anabelen@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(15, 'roberto_gar', 'roberto.g@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(16, 'elena_nav', 'elena.navarro@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(17, 'david_mol', 'david.molina@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(18, 'sara_ortega', 'sara.ortega@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(19, 'alberto_vaz', 'alberto.v@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(20, 'lucia_torres', 'lucia.torres@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(21, 'fernando_gil', 'fernando.gil@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(22, 'paula_cano', 'paula.cano@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(23, 'ivan_romero', 'ivan.romero@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(24, 'carmen_vega', 'carmen.vega@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(25, 'raul_blasco', 'raul.blasco@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 0),
(26, 'natalia_mir', 'natalia.mir@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(27, 'oscar_parra', 'oscar.parra@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(28, 'beatriz_soler', 'beatriz.soler@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(29, 'hugo_crespo', 'hugo.crespo@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 1),
(30, 'irene_pastor', 'irene.pastor@cliente.es', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente', 0);

-- Datos de prueba: clientes
INSERT INTO cliente (id_cliente, id_usuario, dni, nombre, apellidos, telefono, direccion) VALUES
(1,  4,  '48123456A', 'Laura',    'Gómez Martínez',    '611223344', 'Av. de la Libertad 14, Elche'),
(2,  5,  '74987654B', 'Pedro',    'Sánchez Ruiz',      '699887766', 'Calle Mayor 28, Orihuela'),
(3,  7,  '48556677C', 'Daniel',   'Rives Iváñez',      '622334455', 'Av. de Novelda 45, Elche'),
(4,  14, '21334455D', 'Ana Belén','López Sempere',     '633445566', 'Calle Reina Victoria 82, Elche'),
(5,  15, '74112233E', 'Roberto',  'García Penalva',    '644556677', 'Av. Alfonso X el Sabio 19, Alicante'),
(6,  16, '48667788F', 'Elena',    'Navarro Valero',    '655667788', 'Calle San Vicente 10, Crevillent'),
(7,  17, '29887766G', 'David',    'Molina Hurtado',    '666778899', 'Paseo de Germanías 31, Elda'),
(8,  18, '48223344H', 'Sara',     'Ortega Maciá',      '677889900', 'Calle Gabriel Miró 7, Santa Pola'),
(9,  19, '52334411J', 'Alberto',  'Vázquez Soler',     '688990011', 'Av. Maisonnave 50, Alicante'),
(10, 20, '74556611K', 'Lucía',    'Torres Campello',   '612345678', 'Calle Ramón y Cajal 15, San Vicente'),
(11, 21, '48990011L', 'Fernando', 'Gil Antón',         '623456789', 'Av. Constitución 63, Novelda'),
(12, 22, '21778899M', 'Paula',    'Cano Berenguer',    '634567890', 'Calle Ancha de Castelar 42, San Vicente'),
(13, 23, '74332211N', 'Iván',     'Romero Esclapez',   '645678901', 'Av. del País Valenciano 8, Guardamar'),
(14, 24, '48776655P', 'Carmen',   'Vega Ferrández',    '656789012', 'Calle Obispo Tormo 23, Elche'),
(15, 25, '21998877Q', 'Raúl',     'BlascoMira',        '667890123', 'Calle Colón 18, Villajoyosa'),
(16, 26, '74665544R', 'Natalia',  'Miralles Orts',     '678901234', 'Av. Mediterráneo 104, Benidorm'),
(17, 27, '48331122S', 'Óscar',    'Parra Cascales',    '689012345', 'Calle Calderón de la Barca 9, Almoradí'),
(18, 28, '21445566T', 'Beatriz',  'Soler Agulló',      '690123456', 'Av. Juan Carlos I 12, Callosa de Segura'),
(19, 29, '74889900V', 'Hugo',     'Crespo Soriano',    '601234567', 'Calle Maestro Albéniz 5, Aspe'),
(20, 30, '48119988W', 'Irene',    'Pastor Galiano',    '619876543', 'Av. de Alicante 77, Elche');

-- Datos de prueba: vehículos
INSERT INTO vehiculo (id_vehiculo, id_cliente, matricula, marca, modelo, anio, kilometraje, combustible, color) VALUES
(1, 1, '1234LGM', 'Seat', 'León 1.5 TSI', 2020, 62400, 'Gasolina', '#DC2626'),
(2, 1, '5678KRT', 'Toyota', 'Yaris Hybrid', 2018, 89100, 'Híbrido', '#FFFFFF'),
(3, 2, '9012MNP', 'Ford', 'Focus ST-Line', 2022, 31500, 'Gasolina', '#2563EB'),
(4, 3, '4521MVX', 'Volkswagen', 'Golf 2.0 TDI', 2021, 54200, 'Diésel', '#64748B'),
(5, 3, '8834KZP', 'Cupra', 'Formentor VZ', 2024, 14800, 'Híbrido', '#475569'),
(6, 4, '3190JHT', 'Peugeot', '308 PureTech', 2017, 112000, 'Gasolina', '#FFFFFF'),
(7, 5, '7742LBN', 'Renault', 'Clio E-Tech', 2021, 46800, 'Híbrido', '#EA580C'),
(8, 6, '6023HWP', 'BMW', 'Serie 3 320d', 2015, 168500, 'Diésel', '#18181B'),
(9, 7, '1948MBD', 'Audi', 'A3 Sportback 35 TFSI', 2023, 22300, 'Gasolina', '#64748B'),
(10, 8, '5309KGL', 'Hyundai', 'Tucson 1.6 CRDi', 2019, 79400, 'Diésel', '#CBD5E1'),
(11, 9, '8412LVW', 'Kia', 'Sportage HEV', 2022, 38900, 'Híbrido', '#16A34A'),
(12, 10, '2675JRM', 'Mercedes-Benz', 'Clase A 200d', 2018, 97600, 'Diésel', '#64748B'),
(13, 11, '9183KDF', 'Mazda', 'CX-30 Skyactiv-G', 2020, 58100, 'Híbrido', '#991B1B'),
(14, 12, '4056LHT', 'Citroën', 'C4 BlueHDi', 2021, 67300, 'Diésel', '#D6C7B2'),
(15, 13, '7329GVK', 'Nissan', 'Qashqai dCi', 2014, 184200, 'Diésel', '#A16207'),
(16, 14, '1592MJR', 'Volvo', 'XC40 Recharge', 2023, 19500, 'Eléctrico', '#1E3A8A'),
(17, 15, '6840HBL', 'Skoda', 'Octavia Combi TDI', 2016, 143000, 'Diésel', '#2563EB'),
(18, 16, '3917LWP', 'Dacia', 'Sandero Stepway', 2022, 29400, 'GLP', '#EA580C'),
(19, 17, '8204JCF', 'Seat', 'Ibiza 1.0 TSI', 2017, 105800, 'Gasolina', '#FFFFFF'),
(20, 18, '5461KVM', 'Toyota', 'Corolla Touring', 2020, 74200, 'Híbrido', '#CBD5E1'),
(21, 19, '2738MNP', 'Ford', 'Puma EcoBoost MHEV', 2024, 9800, 'Híbrido', '#475569'),
(22, 20, '9615JXL', 'Volkswagen', 'Tiguan 2.0 TDI', 2018, 118500, 'Diésel', '#FFFFFF'),
(23, 1, '3344MKR', 'Peugeot', '2008 Allure', 2023, 16400, 'Gasolina', '#2563EB'),
(24, 2, '7120HZT', 'BMW', 'X1 sDrive18d', 2016, 139000, 'Diésel', '#78350F'),
(25, 3, '6490LDF', 'Renault', 'Mégane RS Line', 2021, 49000, 'Gasolina', '#EAB308'),
(26, 4, '1085KWB', 'Audi', 'Q3 35 TDI', 2019, 86500, 'Diésel', '#18181B'),
(27, 5, '4902MCX', 'Hyundai', 'i30 N Line', 2023, 24100, 'Gasolina', '#DC2626'),
(28, 6, '8573JGP', 'Kia', 'Ceed Tourer', 2017, 126700, 'Diésel', '#64748B');

-- Datos de prueba: citas (todos los estados)
INSERT INTO cita (id_cita, id_vehiculo, id_mecanico, fecha_solicitud, fecha_cita, motivo, estado, horas_trabajo, coste_hora, materiales_usados, coste_materiales) VALUES
(1,  1,  3,  '2026-09-10 09:15:00', '2026-09-12 10:00:00', 'Revisión de los 60.000 km y cambio de aceite + filtros',                 'finalizada', 2.50, 45.00, 'Aceite 5W30, Filtro de aceite, Filtro de aire, Filtro de habitáculo', 92.50),
(2,  2,  3,  '2026-09-14 11:30:00', '2026-09-16 09:00:00', 'Ruido al frenar en tren delantero y cambio de líquido',                  'finalizada', 2.00, 45.00, 'Pastillas de freno, Discos de freno, Líquido de frenos DOT4', 165.00),
(3,  3,  8,  '2026-09-18 16:00:00', '2026-09-20 11:00:00', 'Sustitución de batería y revisión del sistema de carga',                 'finalizada', 1.00, 45.00, 'Batería 12V', 115.00),
(4,  4,  11, '2026-09-21 10:00:00', '2026-09-23 16:00:00', 'Cambio completo de kit de distribución y bomba de agua',                 'finalizada', 5.50, 48.00, 'Kit de distribución, Bomba de agua, Correa auxiliar, Líquido refrigerante', 290.00),
(5,  5,  12, '2026-09-25 08:45:00', '2026-09-27 10:00:00', 'Mantenimiento anual deportivo y sustitución de bujías',                  'finalizada', 2.25, 50.00, 'Aceite 5W30, Filtro de aceite, Bujías, Filtro de aire', 142.00),
(6,  6,  3,  '2026-09-28 12:10:00', '2026-09-30 09:00:00', 'Sustitución de embrague completo por desgaste',                          'finalizada', 6.00, 45.00, 'Kit de embrague, Volante bimasa, Valvulina caja de cambios, Retén cigüeñal', 480.00),
(7,  7,  8,  '2026-10-01 09:30:00', '2026-10-03 11:00:00', 'Cambio de 4 neumáticos y alineación de dirección 3D',                   'finalizada', 1.75, 45.00, 'Neumáticos, Válvulas equilibrado, Contrapesos llanta', 360.00),
(8,  8,  11, '2026-10-04 17:20:00', '2026-10-06 10:00:00', 'Fuga en circuito de refrigeración y cambio de termostato',              'finalizada', 3.00, 45.00, 'Termostato electrónico, Manguito radiador, Líquido refrigerante, Abrazaderas metálicas', 128.00),
(9,  9,  12, '2026-10-07 10:15:00', '2026-10-09 12:00:00', 'Primera revisión oficial 20.000 km y diagnosis electrónica',            'finalizada', 1.50, 48.00, 'Aceite 5W30, Filtro de aceite, Filtro de habitáculo', 84.00),
(10, 10, 3,  '2026-10-10 11:00:00', '2026-10-12 16:00:00', 'Limpieza de válvula EGR y regeneración filtro de partículas',           'finalizada', 3.50, 45.00, 'Junta válvula EGR, Aditivo DPF profesional, Filtro de combustible, Aceite 5W30', 135.00),
(11, 11, 8,  '2026-10-12 13:00:00', '2026-10-14 09:00:00', 'Sustitución de pastillas traseras y escobillas limpiaparabrisas',       'finalizada', 1.25, 45.00, 'Pastillas de freno, Escobillas limpiaparabrisas, Líquido limpiaparabrisas', 76.00),
(12, 12, 11, '2026-10-14 09:40:00', '2026-10-16 10:00:00', 'Mantenimiento de caja automática y cambio de ATF',                      'finalizada', 3.25, 50.00, 'Aceite ATF transmisión, Filtro caja automática, Junta cárter transmisión', 215.00),
(13, 13, 12, '2026-10-16 18:00:00', '2026-10-18 11:00:00', 'Recarga de aire acondicionado y desinfección con ozono',                'finalizada', 1.50, 45.00, 'Gas refrigerante R1234yf, Filtro de habitáculo, Aceite compresor A/C', 110.00),
(14, 14, 3,  '2026-10-18 10:20:00', '2026-10-20 09:00:00', 'Cambio de amortiguadores delanteros y copelas de suspensión',          'finalizada', 4.00, 45.00, 'Amortiguadores delanteros, Copelas suspensión, Bieletas barra estabilizadora, Guardapolvos', 310.00),
(15, 15, 8,  '2026-10-20 12:00:00', '2026-10-22 17:00:00', 'Fallo de arranque en frío: cambio de calentadores diésel',              'finalizada', 2.00, 45.00, 'Calentadores diésel, Relé precalentamiento, Filtro de combustible', 148.00),
(16, 16, 11, '2026-10-22 09:00:00', '2026-10-24 10:00:00', 'Revisión de frenos regenerativos y actualización de módulos',           'finalizada', 1.75, 50.00, 'Líquido de frenos DOT4, Filtro de habitáculo', 48.00),
(17, 17, 12, '2026-10-24 16:30:00', '2026-10-26 09:00:00', 'Sustitución de alternador y correa de accesorios',                      'finalizada', 2.75, 45.00, 'Alternador 140A, Correa auxiliar, Rodillo tensor', 265.00),
(18, 18, 3,  '2026-10-26 11:15:00', '2026-10-28 12:00:00', 'Revisión pre-ITV completa y reglaje de faros',                         'finalizada', 1.50, 45.00, 'Lámparas H7 LED homologadas, Escobillas limpiaparabrisas, Filtro de aire', 64.00),
(19, 19, 8,  '2026-10-28 10:00:00', '2026-10-30 16:00:00', 'Cambio de bobinas de encendido y juego de bujías iridio',               'finalizada', 1.50, 45.00, 'Bujías, Bobinas de encendido, Filtro de aire', 152.00),
(20, 20, 11, '2026-10-30 17:00:00', '2026-11-02 10:00:00', 'Mantenimiento híbrido 75.000 km y filtro batería HV',                   'finalizada', 2.25, 45.00, 'Aceite 5W30, Filtro de aceite, Filtro refrigeración batería HV, Filtro de habitáculo', 108.00),
(21, 21, 12, '2026-11-01 09:30:00', '2026-11-04 11:00:00', 'Reparación de pinchazo y cambio de pastillas delanteras',               'finalizada', 1.25, 45.00, 'Pastillas de freno, Kit reparación neumático', 68.00),
(22, 22, 3,  '2026-11-03 12:45:00', '2026-11-06 09:00:00', 'Cambio de radiador principal y limpieza de circuito',                   'finalizada', 3.50, 45.00, 'Radiador aluminio, Líquido refrigerante, Termostato electrónico, Tapón vaso expansión', 235.00),
(23, 23, 8,  '2026-11-05 10:00:00', '2026-11-08 10:00:00', 'Revisión anual de garantía y cambio de aceite + filtros',               'finalizada', 2.00, 45.00, 'Aceite 5W30, Filtro de aceite, Filtro de aire', 79.00),
(24, 24, 11, '2026-11-07 16:15:00', '2026-11-10 16:00:00', 'Sustitución de turbo y limpieza de intercooler',                        'finalizada', 6.50, 48.00, 'Turbocompresor Garrett, Juego juntas turbo, Aceite 5W30, Filtro de aceite, Filtro de aire', 640.00),
(25, 2,  3,  '2026-11-09 11:00:00', '2026-11-13 09:00:00', 'Vibración en volante a 120 km/h y revisión de transmisión',             'en_proceso', 1.50, 45.00, 'Fuelle palier delantero, Grasa homocinética, Tuerca buje', 54.00),
(26, 4,  8,  '2026-11-10 09:20:00', '2026-11-13 11:00:00', 'Pérdida de potencia y testigo motor encendido en cuadro',               'en_proceso', 2.00, 45.00, 'Sensor caudalímetro MAF, Filtro de aire, Tubo vacío admisión', 132.00),
(27, 25, 11, '2026-11-11 17:40:00', '2026-11-14 10:00:00', 'Cambio de discos y pastillas de freno en las 4 ruedas',                 'en_proceso', 2.50, 45.00, 'Discos de freno, Pastillas de freno, Líquido de frenos DOT4, Testigo desgaste freno', 245.00),
(28, 26, 12, '2026-11-12 10:10:00', '2026-11-16 09:00:00', 'Revisión de los 90.000 km completa con cambio de todos los filtros',    'confirmada', 0.00, 45.00, 'Aceite 5W30, Filtro de aceite, Filtro de aire, Filtro de habitáculo, Filtro de combustible', 118.00),
(29, 27, 3,  '2026-11-12 13:30:00', '2026-11-17 16:00:00', 'Alineación deportiva y montaje de neumáticos Michelin Pilot Sport',     'confirmada', 0.00, 45.00, 'Neumáticos, Válvulas equilibrado', 420.00),
(30, 3,  NULL,'2026-11-13 08:50:00','2026-11-18 11:00:00', 'Alineación de dirección y revisión de presión de neumáticos',           'pendiente',  0.00, 45.00, NULL, 0.00),
(31, 5,  NULL,'2026-11-13 11:15:00','2026-11-19 10:00:00', 'Revisión de ruido en suspensión delantera al pasar badenes',            'pendiente',  0.00, 45.00, NULL, 0.00),
(32, 28, 8,  '2026-11-02 10:00:00', '2026-11-05 12:00:00', 'Presupuesto de sustitución de línea de escape completa',                'cancelada',  0.50, 45.00, NULL, 0.00);

-- Datos de prueba: facturas (las citas 23 y 24 quedan pendientes de facturar)
INSERT INTO factura (id_factura, id_cita, numero_factura, fecha_emision, importe_mano_obra, importe_repuestos, subtotal, iva, total, pagada) VALUES
(1,  1,  'MF-2026-0001', '2026-09-12 17:30:00', 112.50,  92.50, 205.00,  43.05, 248.05, 1),
(2,  2,  'MF-2026-0002', '2026-09-16 18:10:00',  90.00, 165.00, 255.00,  53.55, 308.55, 1),
(3,  3,  'MF-2026-0003', '2026-09-20 13:45:00',  45.00, 115.00, 160.00,  33.60, 193.60, 1),
(4,  4,  'MF-2026-0004', '2026-09-24 12:00:00', 264.00, 290.00, 554.00, 116.34, 670.34, 1),
(5,  5,  'MF-2026-0005', '2026-09-27 17:00:00', 112.50, 142.00, 254.50,  53.45, 307.95, 1),
(6,  6,  'MF-2026-0006', '2026-10-01 19:00:00', 270.00, 480.00, 750.00, 157.50, 907.50, 1),
(7,  7,  'MF-2026-0007', '2026-10-03 18:20:00',  78.75, 360.00, 438.75,  92.14, 530.89, 1),
(8,  8,  'MF-2026-0008', '2026-10-06 17:40:00', 135.00, 128.00, 263.00,  55.23, 318.23, 1),
(9,  9,  'MF-2026-0009', '2026-10-09 16:15:00',  72.00,  84.00, 156.00,  32.76, 188.76, 1),
(10, 10, 'MF-2026-0010', '2026-10-13 11:30:00', 157.50, 135.00, 292.50,  61.43, 353.93, 0),
(11, 11, 'MF-2026-0011', '2026-10-14 13:50:00',  56.25,  76.00, 132.25,  27.77, 160.02, 1),
(12, 12, 'MF-2026-0012', '2026-10-16 18:30:00', 162.50, 215.00, 377.50,  79.28, 456.78, 1),
(13, 13, 'MF-2026-0013', '2026-10-18 14:00:00',  67.50, 110.00, 177.50,  37.28, 214.78, 1),
(14, 14, 'MF-2026-0014', '2026-10-20 19:10:00', 180.00, 310.00, 490.00, 102.90, 592.90, 0),
(15, 15, 'MF-2026-0015', '2026-10-23 10:20:00',  90.00, 148.00, 238.00,  49.98, 287.98, 1),
(16, 16, 'MF-2026-0016', '2026-10-24 16:45:00',  87.50,  48.00, 135.50,  28.46, 163.96, 1),
(17, 17, 'MF-2026-0017', '2026-10-26 17:30:00', 123.75, 265.00, 388.75,  81.64, 470.39, 0),
(18, 18, 'MF-2026-0018', '2026-10-28 16:00:00',  67.50,  64.00, 131.50,  27.62, 159.12, 1),
(19, 19, 'MF-2026-0019', '2026-10-30 19:15:00',  67.50, 152.00, 219.50,  46.10, 265.60, 0),
(20, 20, 'MF-2026-0020', '2026-11-02 18:00:00', 101.25, 108.00, 209.25,  43.94, 253.19, 1),
(21, 21, 'MF-2026-0021', '2026-11-04 16:30:00',  56.25,  68.00, 124.25,  26.09, 150.34, 0),
(22, 22, 'MF-2026-0022', '2026-11-06 18:45:00', 157.50, 235.00, 392.50,  82.43, 474.93, 0);
