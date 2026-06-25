-- =====================================================================
-- Sistema de Ticketing - Copa Mundial 2026
-- Seed inicial ampliado con datos reales de FIFA World Cup 2026
--
-- NO se modifican los bloques de USUARIO ni ENTRADA del seed original.
-- Se agregan: paises, 48 equipos, 16 estadios, sectores, y los 72 partidos
-- reales de fase de grupos como eventos adicionales (ids 101-172).
--
-- Nota sobre precios: la tabla sector solo permite un costo fijo por sector.
-- FIFA maneja precios dinamicos por partido/categoria, por eso estos costos
-- quedan como valores referenciales de desarrollo en USD.
-- =====================================================================
USE bd_mundial_2026;

-- ---------------------------------------------------------------------
-- PAIS
-- ---------------------------------------------------------------------
INSERT INTO pais (nombre) VALUES
  ('USA'),
  ('Canada'),
  ('Mexico'),
  ('Uruguay'),
  ('Argentina'),
  ('Brasil'),
  ('South Africa'),
  ('South Korea'),
  ('Czechia'),
  ('Bosnia and Herzegovina'),
  ('Qatar'),
  ('Switzerland'),
  ('Morocco'),
  ('Haiti'),
  ('Scotland'),
  ('Paraguay'),
  ('Australia'),
  ('Turkey'),
  ('Germany'),
  ('Curacao'),
  ('Cote d''Ivoire'),
  ('Ecuador'),
  ('Netherlands'),
  ('Japan'),
  ('Sweden'),
  ('Tunisia'),
  ('Belgium'),
  ('Egypt'),
  ('Iran'),
  ('New Zealand'),
  ('Spain'),
  ('Cabo Verde'),
  ('Saudi Arabia'),
  ('France'),
  ('Senegal'),
  ('Iraq'),
  ('Norway'),
  ('Algeria'),
  ('Austria'),
  ('Jordan'),
  ('Portugal'),
  ('Democratic Republic of the Congo'),
  ('Uzbekistan'),
  ('Colombia'),
  ('England'),
  ('Croatia'),
  ('Ghana'),
  ('Panama');

-- ---------------------------------------------------------------------
-- USUARIOS PARA LOGIN
-- Passwords de desarrollo:
--   admins: admin123
--   funcionarios: func123
--   usuarios generales: ana123, bruno123, carla123
-- ---------------------------------------------------------------------
INSERT INTO usuario (email, password_hash, nombre, apellido, rol) VALUES
  -- Administradores de pais sede
  ('admin.usa@mundial.com',    'admin123', 'Laura',  'Fernandez', 'Administrador'),
  ('admin.canada@mundial.com', 'admin123', 'Sophie', 'Tremblay',  'Administrador'),
  ('admin.mexico@mundial.com', 'admin123', 'Carlos', 'Hernandez', 'Administrador'),

  -- Funcionarios USA
  ('ethan.miller@mundial.com',   'func123', 'Ethan',   'Miller',  'Funcionario'),
  ('sophia.johnson@mundial.com', 'func123', 'Sophia',  'Johnson', 'Funcionario'),
  ('michael.brown@mundial.com',  'func123', 'Michael', 'Brown',   'Funcionario'),
  ('emily.davis@mundial.com',    'func123', 'Emily',   'Davis',   'Funcionario'),

  -- Funcionarios Canada
  ('liam.campbell@mundial.com', 'func123', 'Liam',  'Campbell', 'Funcionario'),
  ('ava.tremblay@mundial.com',  'func123', 'Ava',   'Tremblay', 'Funcionario'),
  ('noah.martin@mundial.com',   'func123', 'Noah',  'Martin',   'Funcionario'),
  ('chloe.wilson@mundial.com',  'func123', 'Chloe', 'Wilson',   'Funcionario'),

  -- Funcionarios Mexico
  ('diego.martinez@mundial.com',    'func123', 'Diego',   'Martinez',  'Funcionario'),
  ('valeria.garcia@mundial.com',    'func123', 'Valeria', 'Garcia',    'Funcionario'),
  ('mateo.lopez@mundial.com',       'func123', 'Mateo',   'Lopez',     'Funcionario'),
  ('camila.hernandez@mundial.com',  'func123', 'Camila',  'Hernandez', 'Funcionario'),

  -- Usuarios compradores
  ('ana@mail.com',   'ana123',   'Ana',   'Lopez', 'UsuarioGen'),
  ('bruno@mail.com', 'bruno123', 'Bruno', 'Diaz',  'UsuarioGen'),
  ('carla@mail.com', 'carla123', 'Carla', 'Ramos', 'UsuarioGen');

-- ---------------------------------------------------------------------
-- ADMINISTRADORES POR PAIS SEDE
-- ---------------------------------------------------------------------
INSERT INTO adminpais (email_usuario, fecha_asignacion, nombre_pais) VALUES
  ('admin.usa@mundial.com',    '2026-01-15', 'USA'),
  ('admin.canada@mundial.com', '2026-01-15', 'Canada'),
  ('admin.mexico@mundial.com', '2026-01-15', 'Mexico');

-- ---------------------------------------------------------------------
-- FUNCIONARIOS DE ACCESO POR PAIS SEDE
-- ---------------------------------------------------------------------
INSERT INTO funcionario (email_usuario, numero_legajo, nombre_pais) VALUES
  -- USA
  ('ethan.miller@mundial.com',   'USA-F-001', 'USA'),
  ('sophia.johnson@mundial.com', 'USA-F-002', 'USA'),
  ('michael.brown@mundial.com',  'USA-F-003', 'USA'),
  ('emily.davis@mundial.com',    'USA-F-004', 'USA'),

  -- Canada
  ('liam.campbell@mundial.com', 'CAN-F-001', 'Canada'),
  ('ava.tremblay@mundial.com',  'CAN-F-002', 'Canada'),
  ('noah.martin@mundial.com',   'CAN-F-003', 'Canada'),
  ('chloe.wilson@mundial.com',  'CAN-F-004', 'Canada'),

  -- Mexico
  ('diego.martinez@mundial.com',   'MEX-F-001', 'Mexico'),
  ('valeria.garcia@mundial.com',   'MEX-F-002', 'Mexico'),
  ('mateo.lopez@mundial.com',      'MEX-F-003', 'Mexico'),
  ('camila.hernandez@mundial.com', 'MEX-F-004', 'Mexico');

-- ---------------------------------------------------------------------
-- USUARIOS COMPRADORES
-- ---------------------------------------------------------------------
INSERT INTO usuariogen (email_usuario, fecha_registro, estado_verificacion) VALUES
  ('ana@mail.com',   '2026-03-01', TRUE),
  ('bruno@mail.com', '2026-03-05', TRUE),
  ('carla@mail.com', '2026-03-10', TRUE);

-- ---------------------------------------------------------------------
-- DIRECCIONES
-- ---------------------------------------------------------------------
INSERT INTO direccion (email_usuario, pais, localidad, calle, numero, codigo_postal) VALUES
  -- Administradores
  ('admin.usa@mundial.com',    'USA',    'New York',          '5th Avenue',            '101',  '10001'),
  ('admin.canada@mundial.com', 'Canada', 'Toronto',           'Bay Street',            '100',  'M5J 2N8'),
  ('admin.mexico@mundial.com', 'Mexico', 'Ciudad de Mexico',  'Paseo de la Reforma',   '222',  '06600'),

  -- Funcionarios USA
  ('ethan.miller@mundial.com',   'USA', 'New York',    'Broadway',         '202',  '10002'),
  ('sophia.johnson@mundial.com', 'USA', 'Los Angeles', 'Sunset Boulevard', '1450', '90028'),
  ('michael.brown@mundial.com',  'USA', 'Dallas',      'Commerce Street',  '310',  '75201'),
  ('emily.davis@mundial.com',    'USA', 'Seattle',     'Pine Street',      '88',   '98101'),

  -- Funcionarios Canada
  ('liam.campbell@mundial.com', 'Canada', 'Toronto',   'King Street',          '51',   'M5H 1A1'),
  ('ava.tremblay@mundial.com',  'Canada', 'Vancouver', 'Robson Street',        '777',  'V6E 1B2'),
  ('noah.martin@mundial.com',   'Canada', 'Montreal',  'Rue Sainte-Catherine', '1200', 'H3B 1K1'),
  ('chloe.wilson@mundial.com',  'Canada', 'Ottawa',    'Bank Street',          '65',   'K1P 5N2'),

  -- Funcionarios Mexico
  ('diego.martinez@mundial.com',   'Mexico', 'Ciudad de Mexico', 'Avenida Insurgentes',   '900',  '03100'),
  ('valeria.garcia@mundial.com',   'Mexico', 'Guadalajara',      'Avenida Vallarta',      '1440', '44110'),
  ('mateo.lopez@mundial.com',      'Mexico', 'Monterrey',        'Avenida Constitucion',  '500',  '64000'),
  ('camila.hernandez@mundial.com', 'Mexico', 'Puebla',            'Avenida Juarez',       '210',  '72000'),

  -- Usuarios compradores
  ('ana@mail.com',   'Uruguay',   'Montevideo',   '18 de Julio', '1234', '11200'),
  ('bruno@mail.com', 'Argentina', 'Buenos Aires', 'Corrientes',   '500',  'C1043'),
  ('carla@mail.com', 'Uruguay',   'Salto',        'Uruguay',      '77',   '50000');

-- ---------------------------------------------------------------------
-- DOCUMENTOS
-- ---------------------------------------------------------------------
INSERT INTO documento (documento, pais, tipo, email_usuario) VALUES
  -- Administradores
  ('USA-PAS-1001', 'USA',    'Pasaporte', 'admin.usa@mundial.com'),
  ('CAN-PAS-1002', 'Canada', 'Pasaporte', 'admin.canada@mundial.com'),
  ('MEX-PAS-1003', 'Mexico', 'Pasaporte', 'admin.mexico@mundial.com'),

  -- Funcionarios USA
  ('USA-DL-2001', 'USA', 'Driver License', 'ethan.miller@mundial.com'),
  ('USA-DL-2002', 'USA', 'Driver License', 'sophia.johnson@mundial.com'),
  ('USA-DL-2003', 'USA', 'Driver License', 'michael.brown@mundial.com'),
  ('USA-DL-2004', 'USA', 'Driver License', 'emily.davis@mundial.com'),

  -- Funcionarios Canada
  ('CAN-SIN-2001', 'Canada', 'SIN', 'liam.campbell@mundial.com'),
  ('CAN-SIN-2002', 'Canada', 'SIN', 'ava.tremblay@mundial.com'),
  ('CAN-SIN-2003', 'Canada', 'SIN', 'noah.martin@mundial.com'),
  ('CAN-SIN-2004', 'Canada', 'SIN', 'chloe.wilson@mundial.com'),

  -- Funcionarios Mexico
  ('MEX-CURP-2001', 'Mexico', 'CURP', 'diego.martinez@mundial.com'),
  ('MEX-CURP-2002', 'Mexico', 'CURP', 'valeria.garcia@mundial.com'),
  ('MEX-CURP-2003', 'Mexico', 'CURP', 'mateo.lopez@mundial.com'),
  ('MEX-CURP-2004', 'Mexico', 'CURP', 'camila.hernandez@mundial.com'),

  -- Usuarios compradores
  ('UY-CI-3001',  'Uruguay',   'CI',  'ana@mail.com'),
  ('AR-DNI-4001', 'Argentina', 'DNI', 'bruno@mail.com'),
  ('UY-CI-3002',  'Uruguay',   'CI',  'carla@mail.com');

-- ---------------------------------------------------------------------
-- TELEFONOS
-- ---------------------------------------------------------------------
INSERT INTO telefono (numero, email_usuario) VALUES
  -- Administradores
  ('+1 212 555 0101', 'admin.usa@mundial.com'),
  ('+1 416 555 0102', 'admin.canada@mundial.com'),
  ('+52 55 5555 0103', 'admin.mexico@mundial.com'),

  -- Funcionarios USA
  ('+1 212 555 0201', 'ethan.miller@mundial.com'),
  ('+1 310 555 0202', 'sophia.johnson@mundial.com'),
  ('+1 214 555 0203', 'michael.brown@mundial.com'),
  ('+1 206 555 0204', 'emily.davis@mundial.com'),

  -- Funcionarios Canada
  ('+1 416 555 0301', 'liam.campbell@mundial.com'),
  ('+1 604 555 0302', 'ava.tremblay@mundial.com'),
  ('+1 514 555 0303', 'noah.martin@mundial.com'),
  ('+1 613 555 0304', 'chloe.wilson@mundial.com'),

  -- Funcionarios Mexico
  ('+52 55 5555 0401', 'diego.martinez@mundial.com'),
  ('+52 33 5555 0402', 'valeria.garcia@mundial.com'),
  ('+52 81 5555 0403', 'mateo.lopez@mundial.com'),
  ('+52 222 555 0404', 'camila.hernandez@mundial.com'),

  -- Usuarios compradores
  ('+598 99 111 222', 'ana@mail.com'),
  ('+598 98 333 444', 'ana@mail.com'),
  ('+54 11 5555 6666', 'bruno@mail.com'),
  ('+598 99 777 888', 'carla@mail.com');

-- ---------------------------------------------------------------------
-- DISPOSITIVOS DE VALIDACION ASIGNADOS A FUNCIONARIOS
-- ---------------------------------------------------------------------
INSERT INTO dispositivo (id, device, descripcion, fecha_asignacion, email_funcionario) VALUES
  -- USA
  (1, 'SCAN-USA-01', 'Lector puerta norte New York', '2026-06-01', 'ethan.miller@mundial.com'),
  (2, 'SCAN-USA-02', 'Lector puerta sur Los Angeles', '2026-06-01', 'sophia.johnson@mundial.com'),
  (3, 'SCAN-USA-03', 'Lector puerta este Dallas', '2026-06-01', 'michael.brown@mundial.com'),
  (4, 'SCAN-USA-04', 'Lector puerta oeste Seattle', '2026-06-01', 'emily.davis@mundial.com'),

  -- Canada
  (5, 'SCAN-CAN-01', 'Lector puerta norte Toronto', '2026-06-01', 'liam.campbell@mundial.com'),
  (6, 'SCAN-CAN-02', 'Lector puerta sur Vancouver', '2026-06-01', 'ava.tremblay@mundial.com'),
  (7, 'SCAN-CAN-03', 'Lector puerta este Montreal', '2026-06-01', 'noah.martin@mundial.com'),
  (8, 'SCAN-CAN-04', 'Lector puerta oeste Ottawa', '2026-06-01', 'chloe.wilson@mundial.com'),

  -- Mexico
  (9, 'SCAN-MEX-01', 'Lector puerta norte Ciudad de Mexico', '2026-06-01', 'diego.martinez@mundial.com'),
  (10, 'SCAN-MEX-02', 'Lector puerta sur Guadalajara', '2026-06-01', 'valeria.garcia@mundial.com'),
  (11, 'SCAN-MEX-03', 'Lector puerta este Monterrey', '2026-06-01', 'mateo.lopez@mundial.com'),
  (12, 'SCAN-MEX-04', 'Lector puerta oeste Puebla', '2026-06-01', 'camila.hernandez@mundial.com');

-- ---------------------------------------------------------------------
-- EQUIPO: 48 selecciones del Mundial 2026
-- ---------------------------------------------------------------------
INSERT INTO equipo (id, nombre, pais) VALUES
  (1, 'Uruguay', 'Uruguay'),
  (2, 'Argentina', 'Argentina'),
  (3, 'Brasil', 'Brasil'),
  (4, 'Mexico', 'Mexico'),
  (5, 'USA', 'USA'),
  (6, 'Canada', 'Canada'),
  (7, 'South Africa', 'South Africa'),
  (8, 'South Korea', 'South Korea'),
  (9, 'Czechia', 'Czechia'),
  (10, 'Bosnia and Herzegovina', 'Bosnia and Herzegovina'),
  (11, 'Qatar', 'Qatar'),
  (12, 'Switzerland', 'Switzerland'),
  (13, 'Morocco', 'Morocco'),
  (14, 'Haiti', 'Haiti'),
  (15, 'Scotland', 'Scotland'),
  (16, 'Paraguay', 'Paraguay'),
  (17, 'Australia', 'Australia'),
  (18, 'Turkey', 'Turkey'),
  (19, 'Germany', 'Germany'),
  (20, 'Curacao', 'Curacao'),
  (21, 'Cote d''Ivoire', 'Cote d''Ivoire'),
  (22, 'Ecuador', 'Ecuador'),
  (23, 'Netherlands', 'Netherlands'),
  (24, 'Japan', 'Japan'),
  (25, 'Sweden', 'Sweden'),
  (26, 'Tunisia', 'Tunisia'),
  (27, 'Belgium', 'Belgium'),
  (28, 'Egypt', 'Egypt'),
  (29, 'Iran', 'Iran'),
  (30, 'New Zealand', 'New Zealand'),
  (31, 'Spain', 'Spain'),
  (32, 'Cabo Verde', 'Cabo Verde'),
  (33, 'Saudi Arabia', 'Saudi Arabia'),
  (34, 'France', 'France'),
  (35, 'Senegal', 'Senegal'),
  (36, 'Iraq', 'Iraq'),
  (37, 'Norway', 'Norway'),
  (38, 'Algeria', 'Algeria'),
  (39, 'Austria', 'Austria'),
  (40, 'Jordan', 'Jordan'),
  (41, 'Portugal', 'Portugal'),
  (42, 'Democratic Republic of the Congo', 'Democratic Republic of the Congo'),
  (43, 'Uzbekistan', 'Uzbekistan'),
  (44, 'Colombia', 'Colombia'),
  (45, 'England', 'England'),
  (46, 'Croatia', 'Croatia'),
  (47, 'Ghana', 'Ghana'),
  (48, 'Panama', 'Panama');

-- ---------------------------------------------------------------------
-- ESTADIOS SEDE 2026
-- ---------------------------------------------------------------------
INSERT INTO estadio (id, nombre, pais, ciudad) VALUES
  (1, 'New York New Jersey Stadium', 'USA', 'East Rutherford'),
  (2, 'Toronto Stadium', 'Canada', 'Toronto'),
  (3, 'BC Place Vancouver', 'Canada', 'Vancouver'),
  (4, 'Guadalajara Stadium', 'Mexico', 'Zapopan'),
  (5, 'Mexico City Stadium', 'Mexico', 'Mexico City'),
  (6, 'Monterrey Stadium', 'Mexico', 'Guadalupe'),
  (7, 'Atlanta Stadium', 'USA', 'Atlanta'),
  (8, 'Boston Stadium', 'USA', 'Foxborough'),
  (9, 'Dallas Stadium', 'USA', 'Arlington'),
  (10, 'Houston Stadium', 'USA', 'Houston'),
  (11, 'Kansas City Stadium', 'USA', 'Kansas City'),
  (12, 'Los Angeles Stadium', 'USA', 'Inglewood'),
  (13, 'Miami Stadium', 'USA', 'Miami Gardens'),
  (14, 'Philadelphia Stadium', 'USA', 'Philadelphia'),
  (15, 'San Francisco Bay Area Stadium', 'USA', 'Santa Clara'),
  (16, 'Seattle Stadium', 'USA', 'Seattle');

-- ---------------------------------------------------------------------
-- SECTORES: 4 categorias FIFA por estadio
-- ---------------------------------------------------------------------
INSERT INTO sector (id, codigo, capacidad_maxima, costo_entrada, id_estadio) VALUES
  (1, 'CAT 1', 20166, 3495.00, 1),
  (2, 'CAT 2', 24199, 2337.50, 1),
  (3, 'CAT 3', 24199, 1502.50, 1),
  (4, 'CAT 4', 12099, 1045.00, 1),
  (5, 'CAT 1', 10759, 1095.00, 2),
  (6, 'CAT 2', 12911, 787.50, 2),
  (7, 'CAT 3', 12911, 435.00, 2),
  (8, 'CAT 4', 6455, 207.50, 2),
  (9, 'CAT 1', 13124, 500.00, 3),
  (10, 'CAT 2', 15749, 380.00, 3),
  (11, 'CAT 3', 15749, 180.00, 3),
  (12, 'CAT 4', 7875, 115.00, 3),
  (13, 'CAT 1', 11416, 395.00, 4),
  (14, 'CAT 2', 13699, 297.50, 4),
  (15, 'CAT 3', 13699, 137.50, 4),
  (16, 'CAT 4', 6850, 67.50, 4),
  (17, 'CAT 1', 20206, 1117.50, 5),
  (18, 'CAT 2', 24247, 800.00, 5),
  (19, 'CAT 3', 24247, 442.50, 5),
  (20, 'CAT 4', 12124, 215.00, 5),
  (21, 'CAT 1', 12811, 357.50, 6),
  (22, 'CAT 2', 15373, 270.00, 6),
  (23, 'CAT 3', 15373, 127.50, 6),
  (24, 'CAT 4', 7686, 82.50, 6),
  (25, 'CAT 1', 17060, 1487.50, 7),
  (26, 'CAT 2', 20472, 1042.50, 7),
  (27, 'CAT 3', 20472, 400.00, 7),
  (28, 'CAT 4', 10235, 240.00, 7),
  (29, 'CAT 1', 16036, 767.50, 8),
  (30, 'CAT 2', 19244, 537.50, 8),
  (31, 'CAT 3', 19244, 312.50, 8),
  (32, 'CAT 4', 9622, 167.50, 8),
  (33, 'CAT 1', 17662, 1612.50, 9),
  (34, 'CAT 2', 21195, 1127.50, 9),
  (35, 'CAT 3', 21195, 437.50, 9),
  (36, 'CAT 4', 10597, 257.50, 9),
  (37, 'CAT 1', 17194, 500.00, 10),
  (38, 'CAT 2', 20633, 380.00, 10),
  (39, 'CAT 3', 20633, 180.00, 10),
  (40, 'CAT 4', 10317, 115.00, 10),
  (41, 'CAT 1', 17261, 767.50, 11),
  (42, 'CAT 2', 20714, 537.50, 11),
  (43, 'CAT 3', 20714, 312.50, 11),
  (44, 'CAT 4', 10356, 167.50, 11),
  (45, 'CAT 1', 17623, 1677.50, 12),
  (46, 'CAT 2', 21148, 1202.50, 12),
  (47, 'CAT 3', 21148, 667.50, 12),
  (48, 'CAT 4', 10573, 310.00, 12),
  (49, 'CAT 1', 16120, 832.50, 13),
  (50, 'CAT 2', 19343, 582.50, 13),
  (51, 'CAT 3', 19343, 340.00, 13),
  (52, 'CAT 4', 9672, 177.50, 13),
  (53, 'CAT 1', 17081, 542.50, 14),
  (54, 'CAT 2', 20497, 410.00, 14),
  (55, 'CAT 3', 20497, 197.50, 14),
  (56, 'CAT 4', 10249, 122.50, 14),
  (57, 'CAT 1', 17207, 642.50, 15),
  (58, 'CAT 2', 20648, 482.50, 15),
  (59, 'CAT 3', 20648, 227.50, 15),
  (60, 'CAT 4', 10324, 122.50, 15),
  (61, 'CAT 1', 16731, 500.00, 16),
  (62, 'CAT 2', 20078, 380.00, 16),
  (63, 'CAT 3', 20078, 180.00, 16),
  (64, 'CAT 4', 10038, 115.00, 16);

-- ---------------------------------------------------------------------
-- EVENTO ORIGINAL DEL SEED (se mantiene porque las entradas existentes lo referencian)
-- ---------------------------------------------------------------------
INSERT INTO evento (id, fecha, hora, id_estadio, email_admin, id_equipo_local, id_equipo_visitante) VALUES
  (1, '2026-06-20', '17:00:00', 1, 'admin.usa@mundial.com', 1, 2);

INSERT INTO evento_sector (id_evento, id_sector) VALUES
  (1, 1), (1, 2), (1, 3);

INSERT INTO funcionario_sector_evento (email_funcionario, id_evento, id_sector) VALUES
  ('ethan.miller@mundial.com', 1, 1),
  ('ethan.miller@mundial.com', 1, 2),
  ('sophia.johnson@mundial.com', 1, 3);

-- ---------------------------------------------------------------------
-- EVENTOS REALES FIFA WORLD CUP 2026 - FASE DE GRUPOS (ids 101-172)
-- Horarios cargados en hora Central (CT) segun calendario fuente.
-- ---------------------------------------------------------------------
INSERT INTO evento (id, fecha, hora, id_estadio, email_admin, id_equipo_local, id_equipo_visitante) VALUES
  (101, '2026-06-11', '14:00:00', 5, 'admin.mexico@mundial.com', 4, 7),
  (102, '2026-06-11', '21:00:00', 4, 'admin.mexico@mundial.com', 8, 9),
  (103, '2026-06-12', '14:00:00', 2, 'admin.canada@mundial.com', 6, 10),
  (104, '2026-06-12', '20:00:00', 12, 'admin.usa@mundial.com', 5, 16),
  (105, '2026-06-13', '14:00:00', 15, 'admin.usa@mundial.com', 11, 12),
  (106, '2026-06-13', '17:00:00', 1, 'admin.usa@mundial.com', 3, 13),
  (107, '2026-06-13', '20:00:00', 8, 'admin.usa@mundial.com', 14, 15),
  (108, '2026-06-13', '23:00:00', 3, 'admin.canada@mundial.com', 17, 18),
  (109, '2026-06-14', '12:00:00', 10, 'admin.usa@mundial.com', 19, 20),
  (110, '2026-06-14', '15:00:00', 9, 'admin.usa@mundial.com', 23, 24),
  (111, '2026-06-14', '18:00:00', 14, 'admin.usa@mundial.com', 21, 22),
  (112, '2026-06-14', '21:00:00', 6, 'admin.mexico@mundial.com', 25, 26),
  (113, '2026-06-15', '11:00:00', 7, 'admin.usa@mundial.com', 31, 32),
  (114, '2026-06-15', '14:00:00', 16, 'admin.usa@mundial.com', 27, 28),
  (115, '2026-06-15', '17:00:00', 13, 'admin.usa@mundial.com', 33, 1),
  (116, '2026-06-15', '20:00:00', 12, 'admin.usa@mundial.com', 29, 30),
  (117, '2026-06-16', '14:00:00', 1, 'admin.usa@mundial.com', 34, 35),
  (118, '2026-06-16', '17:00:00', 8, 'admin.usa@mundial.com', 36, 37),
  (119, '2026-06-16', '20:00:00', 11, 'admin.usa@mundial.com', 2, 38),
  (120, '2026-06-16', '23:00:00', 15, 'admin.usa@mundial.com', 39, 40),
  (121, '2026-06-17', '12:00:00', 10, 'admin.usa@mundial.com', 41, 42),
  (122, '2026-06-17', '15:00:00', 9, 'admin.usa@mundial.com', 45, 46),
  (123, '2026-06-17', '18:00:00', 2, 'admin.canada@mundial.com', 47, 48),
  (124, '2026-06-17', '21:00:00', 5, 'admin.mexico@mundial.com', 43, 44),
  (125, '2026-06-18', '11:00:00', 7, 'admin.usa@mundial.com', 9, 7),
  (126, '2026-06-18', '14:00:00', 12, 'admin.usa@mundial.com', 12, 10),
  (127, '2026-06-18', '17:00:00', 3, 'admin.canada@mundial.com', 6, 11),
  (128, '2026-06-18', '20:00:00', 4, 'admin.mexico@mundial.com', 4, 8),
  (129, '2026-06-19', '14:00:00', 16, 'admin.usa@mundial.com', 5, 17),
  (130, '2026-06-19', '17:00:00', 8, 'admin.usa@mundial.com', 15, 13),
  (131, '2026-06-19', '19:30:00', 14, 'admin.usa@mundial.com', 3, 14),
  (132, '2026-06-19', '22:00:00', 15, 'admin.usa@mundial.com', 18, 16),
  (133, '2026-06-20', '12:00:00', 10, 'admin.usa@mundial.com', 23, 25),
  (134, '2026-06-20', '15:00:00', 2, 'admin.canada@mundial.com', 19, 21),
  (135, '2026-06-20', '19:00:00', 11, 'admin.usa@mundial.com', 22, 20),
  (136, '2026-06-20', '23:00:00', 6, 'admin.mexico@mundial.com', 26, 24),
  (137, '2026-06-21', '11:00:00', 7, 'admin.usa@mundial.com', 31, 33),
  (138, '2026-06-21', '14:00:00', 12, 'admin.usa@mundial.com', 27, 29),
  (139, '2026-06-21', '17:00:00', 13, 'admin.usa@mundial.com', 1, 32),
  (140, '2026-06-21', '20:00:00', 3, 'admin.canada@mundial.com', 30, 28),
  (141, '2026-06-22', '12:00:00', 9, 'admin.usa@mundial.com', 2, 39),
  (142, '2026-06-22', '16:00:00', 14, 'admin.usa@mundial.com', 34, 36),
  (143, '2026-06-22', '19:00:00', 1, 'admin.usa@mundial.com', 37, 35),
  (144, '2026-06-22', '22:00:00', 15, 'admin.usa@mundial.com', 40, 38),
  (145, '2026-06-23', '12:00:00', 10, 'admin.usa@mundial.com', 41, 43),
  (146, '2026-06-23', '15:00:00', 8, 'admin.usa@mundial.com', 45, 47),
  (147, '2026-06-23', '18:00:00', 2, 'admin.canada@mundial.com', 48, 46),
  (148, '2026-06-23', '21:00:00', 4, 'admin.mexico@mundial.com', 44, 42),
  (149, '2026-06-24', '14:00:00', 3, 'admin.canada@mundial.com', 12, 6),
  (150, '2026-06-24', '14:00:00', 16, 'admin.usa@mundial.com', 10, 11),
  (151, '2026-06-24', '17:00:00', 13, 'admin.usa@mundial.com', 15, 3),
  (152, '2026-06-24', '17:00:00', 7, 'admin.usa@mundial.com', 13, 14),
  (153, '2026-06-24', '20:00:00', 5, 'admin.mexico@mundial.com', 9, 4),
  (154, '2026-06-24', '20:00:00', 6, 'admin.mexico@mundial.com', 7, 8),
  (155, '2026-06-25', '15:00:00', 14, 'admin.usa@mundial.com', 20, 21),
  (156, '2026-06-25', '15:00:00', 1, 'admin.usa@mundial.com', 22, 19),
  (157, '2026-06-25', '18:00:00', 9, 'admin.usa@mundial.com', 24, 25),
  (158, '2026-06-25', '18:00:00', 11, 'admin.usa@mundial.com', 26, 23),
  (159, '2026-06-25', '21:00:00', 12, 'admin.usa@mundial.com', 18, 5),
  (160, '2026-06-25', '21:00:00', 15, 'admin.usa@mundial.com', 16, 17),
  (161, '2026-06-26', '14:00:00', 8, 'admin.usa@mundial.com', 37, 34),
  (162, '2026-06-26', '14:00:00', 2, 'admin.canada@mundial.com', 35, 36),
  (163, '2026-06-26', '19:00:00', 10, 'admin.usa@mundial.com', 32, 33),
  (164, '2026-06-26', '19:00:00', 4, 'admin.mexico@mundial.com', 1, 31),
  (165, '2026-06-26', '22:00:00', 16, 'admin.usa@mundial.com', 28, 29),
  (166, '2026-06-26', '22:00:00', 3, 'admin.canada@mundial.com', 30, 27),
  (167, '2026-06-27', '16:00:00', 1, 'admin.usa@mundial.com', 48, 45),
  (168, '2026-06-27', '16:00:00', 14, 'admin.usa@mundial.com', 46, 47),
  (169, '2026-06-27', '18:30:00', 13, 'admin.usa@mundial.com', 44, 41),
  (170, '2026-06-27', '18:30:00', 7, 'admin.usa@mundial.com', 42, 43),
  (171, '2026-06-27', '21:00:00', 11, 'admin.usa@mundial.com', 38, 39),
  (172, '2026-06-27', '21:00:00', 9, 'admin.usa@mundial.com', 40, 2);

-- Habilito los 4 sectores por evento real.
INSERT INTO evento_sector (id_evento, id_sector) VALUES
  (101, 17),
  (101, 18),
  (101, 19),
  (101, 20),
  (102, 13),
  (102, 14),
  (102, 15),
  (102, 16),
  (103, 5),
  (103, 6),
  (103, 7),
  (103, 8),
  (104, 45),
  (104, 46),
  (104, 47),
  (104, 48),
  (105, 57),
  (105, 58),
  (105, 59),
  (105, 60),
  (106, 1),
  (106, 2),
  (106, 3),
  (106, 4),
  (107, 29),
  (107, 30),
  (107, 31),
  (107, 32),
  (108, 9),
  (108, 10),
  (108, 11),
  (108, 12),
  (109, 37),
  (109, 38),
  (109, 39),
  (109, 40),
  (110, 33),
  (110, 34),
  (110, 35),
  (110, 36),
  (111, 53),
  (111, 54),
  (111, 55),
  (111, 56),
  (112, 21),
  (112, 22),
  (112, 23),
  (112, 24),
  (113, 25),
  (113, 26),
  (113, 27),
  (113, 28),
  (114, 61),
  (114, 62),
  (114, 63),
  (114, 64),
  (115, 49),
  (115, 50),
  (115, 51),
  (115, 52),
  (116, 45),
  (116, 46),
  (116, 47),
  (116, 48),
  (117, 1),
  (117, 2),
  (117, 3),
  (117, 4),
  (118, 29),
  (118, 30),
  (118, 31),
  (118, 32),
  (119, 41),
  (119, 42),
  (119, 43),
  (119, 44),
  (120, 57),
  (120, 58),
  (120, 59),
  (120, 60),
  (121, 37),
  (121, 38),
  (121, 39),
  (121, 40),
  (122, 33),
  (122, 34),
  (122, 35),
  (122, 36),
  (123, 5),
  (123, 6),
  (123, 7),
  (123, 8),
  (124, 17),
  (124, 18),
  (124, 19),
  (124, 20),
  (125, 25),
  (125, 26),
  (125, 27),
  (125, 28),
  (126, 45),
  (126, 46),
  (126, 47),
  (126, 48),
  (127, 9),
  (127, 10),
  (127, 11),
  (127, 12),
  (128, 13),
  (128, 14),
  (128, 15),
  (128, 16),
  (129, 61),
  (129, 62),
  (129, 63),
  (129, 64),
  (130, 29),
  (130, 30),
  (130, 31),
  (130, 32),
  (131, 53),
  (131, 54),
  (131, 55),
  (131, 56),
  (132, 57),
  (132, 58),
  (132, 59),
  (132, 60),
  (133, 37),
  (133, 38),
  (133, 39),
  (133, 40),
  (134, 5),
  (134, 6),
  (134, 7),
  (134, 8),
  (135, 41),
  (135, 42),
  (135, 43),
  (135, 44),
  (136, 21),
  (136, 22),
  (136, 23),
  (136, 24),
  (137, 25),
  (137, 26),
  (137, 27),
  (137, 28),
  (138, 45),
  (138, 46),
  (138, 47),
  (138, 48),
  (139, 49),
  (139, 50),
  (139, 51),
  (139, 52),
  (140, 9),
  (140, 10),
  (140, 11),
  (140, 12),
  (141, 33),
  (141, 34),
  (141, 35),
  (141, 36),
  (142, 53),
  (142, 54),
  (142, 55),
  (142, 56),
  (143, 1),
  (143, 2),
  (143, 3),
  (143, 4),
  (144, 57),
  (144, 58),
  (144, 59),
  (144, 60),
  (145, 37),
  (145, 38),
  (145, 39),
  (145, 40),
  (146, 29),
  (146, 30),
  (146, 31),
  (146, 32),
  (147, 5),
  (147, 6),
  (147, 7),
  (147, 8),
  (148, 13),
  (148, 14),
  (148, 15),
  (148, 16),
  (149, 9),
  (149, 10),
  (149, 11),
  (149, 12),
  (150, 61),
  (150, 62),
  (150, 63),
  (150, 64),
  (151, 49),
  (151, 50),
  (151, 51),
  (151, 52),
  (152, 25),
  (152, 26),
  (152, 27),
  (152, 28),
  (153, 17),
  (153, 18),
  (153, 19),
  (153, 20),
  (154, 21),
  (154, 22),
  (154, 23),
  (154, 24),
  (155, 53),
  (155, 54),
  (155, 55),
  (155, 56),
  (156, 1),
  (156, 2),
  (156, 3),
  (156, 4),
  (157, 33),
  (157, 34),
  (157, 35),
  (157, 36),
  (158, 41),
  (158, 42),
  (158, 43),
  (158, 44),
  (159, 45),
  (159, 46),
  (159, 47),
  (159, 48),
  (160, 57),
  (160, 58),
  (160, 59),
  (160, 60),
  (161, 29),
  (161, 30),
  (161, 31),
  (161, 32),
  (162, 5),
  (162, 6),
  (162, 7),
  (162, 8),
  (163, 37),
  (163, 38),
  (163, 39),
  (163, 40),
  (164, 13),
  (164, 14),
  (164, 15),
  (164, 16),
  (165, 61),
  (165, 62),
  (165, 63),
  (165, 64),
  (166, 9),
  (166, 10),
  (166, 11),
  (166, 12),
  (167, 1),
  (167, 2),
  (167, 3),
  (167, 4),
  (168, 53),
  (168, 54),
  (168, 55),
  (168, 56),
  (169, 49),
  (169, 50),
  (169, 51),
  (169, 52),
  (170, 25),
  (170, 26),
  (170, 27),
  (170, 28),
  (171, 41),
  (171, 42),
  (171, 43),
  (171, 44),
  (172, 33),
  (172, 34),
  (172, 35),
  (172, 36);

-- ---------------------------------------------------------------------
-- VENTAS / ENTRADAS / TRANSFERENCIA / VALIDACION (SIN CAMBIOS)
-- ---------------------------------------------------------------------
INSERT INTO venta
  (id, fecha, fecha_confirmacion, fecha_pago, fecha_cancelacion, estado,
   monto_total, comision_aplicada, email_usuario, id_evento)
VALUES
  (1, '2026-06-10 14:30:00', '2026-06-10 14:35:00', '2026-06-10 14:40:00', NULL,
   'paga', 6124.13, 5.00, 'ana@mail.com', 1),
  (2, '2026-06-11 09:15:00', '2026-06-11 09:20:00', '2026-06-11 09:25:00', NULL,
   'paga', 4732.88, 5.00, 'carla@mail.com', 1),
  (3, NOW(), NULL, NULL, NULL,
   'pendiente', 1577.63, 5.00, 'bruno@mail.com', 1),
  (4, NOW(), NULL, NULL, NOW(),
   'cancelada', 1577.63, 5.00, 'bruno@mail.com', 1),
  (5, NOW(), NOW(), NULL, NOW(),
   'cancelada', 1577.63, 5.00, 'ana@mail.com', 1);

INSERT INTO venta_detalle (id_venta, id_sector, cantidad, precio_unitario) VALUES
  (1, 1, 1, 3495.00),
  (1, 2, 1, 2337.50),
  (2, 3, 3, 1502.50),
  (3, 3, 1, 1502.50),
  (4, 3, 1, 1502.50),
  (5, 3, 1, 1502.50);

INSERT INTO entrada (id, estado, nro_transferencias, id_venta, email_propietario, id_evento, id_sector) VALUES
  (1, 'emitida',   1, 1, 'bruno@mail.com', 1, 1),
  (2, 'consumida', 0, 1, 'ana@mail.com',   1, 2),
  (3, 'emitida',   0, 2, 'carla@mail.com', 1, 3),
  (4, 'emitida',   0, 2, 'carla@mail.com', 1, 3),
  (5, 'emitida',   0, 2, 'carla@mail.com', 1, 3),
  (6, 'cancelada', 0, 4, 'bruno@mail.com', 1, 3),
  (7, 'cancelada', 0, 5, 'ana@mail.com',   1, 3);

INSERT INTO transferencia (id, fecha_solicitud, fecha_aceptacion, estado, id_entrada, email_emisor, email_receptor) VALUES
  (1, '2026-06-11 10:00:00', '2026-06-11 12:00:00', 'aceptada', 1, 'ana@mail.com', 'bruno@mail.com');

INSERT INTO validacion (id_entrada, codigo_token, id_dispositivo, email_funcionario, fecha_hora) VALUES
  (2, 'TOK-7F3A-20260620-1645', 1, 'ethan.miller@mundial.com', '2026-06-20 16:45:00');
