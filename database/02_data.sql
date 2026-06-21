-- =====================================================================
-- Sistema de Ticketing - Copa Mundial 2026
-- Datos de prueba (seed) - coherentes con los 5 casos de uso del informe
-- Se ejecuta despues de 01_schema.sql al crear el volumen de Docker.
-- =====================================================================
USE bd_mundial_2026;

-- ---------------------------------------------------------------------
-- PAIS
-- ---------------------------------------------------------------------
INSERT INTO pais (nombre) VALUES
  ('USA'), ('Canada'), ('Mexico'), ('Uruguay'), ('Argentina'), ('Brasil');

-- ---------------------------------------------------------------------
-- USUARIO (jerarquia t,e: cada email pertenece a UN solo subtipo)
-- ---------------------------------------------------------------------
-- NOTA: los passwords aqui son placeholders en texto plano para el seed local.
-- En produccion (y en la entrega final) deben guardarse hasheados (bcrypt/argon2)
-- desde el flujo de registro en la capa de servicios.
INSERT INTO usuario (email, password_hash, nombre, apellido, rol) VALUES
  ('admin.usa@mundial.com', 'admin123',  'Laura',  'Fernandez', 'Administrador'),
  ('admin.canada@mundial.com', 'admin123', 'Sophie', 'Tremblay', 'Administrador'),
  ('admin.mexico@mundial.com', 'admin123', 'Carlos', 'Hernandez', 'Administrador'),
  ('func1@mundial.com',     'func123',   'Pedro',  'Gomez',     'Funcionario'),
  ('func2@mundial.com',     'func123',   'Marta',  'Silva',     'Funcionario'),
  ('ana@mail.com',          'ana123',    'Ana',    'Lopez',     'UsuarioGen'),
  ('bruno@mail.com',        'bruno123',  'Bruno',  'Diaz',      'UsuarioGen'),
  ('carla@mail.com',        'carla123',  'Carla',  'Ramos',     'UsuarioGen');

-- Subtipos
INSERT INTO adminpais (email_usuario, fecha_asignacion, nombre_pais) VALUES
  ('admin.usa@mundial.com',    '2026-01-15', 'USA'),
  ('admin.canada@mundial.com', '2026-01-15', 'Canada'),
  ('admin.mexico@mundial.com', '2026-01-15', 'Mexico');

INSERT INTO funcionario (email_usuario, numero_legajo, nombre_pais) VALUES
  ('func1@mundial.com', 'F-001', 'USA'),
  ('func2@mundial.com', 'F-002', 'USA');

INSERT INTO usuariogen (email_usuario, fecha_registro, estado_verificacion) VALUES
  ('ana@mail.com',   '2026-03-01', TRUE),
  ('bruno@mail.com', '2026-03-05', TRUE),
  ('carla@mail.com', '2026-03-10', TRUE);

-- ---------------------------------------------------------------------
-- DIRECCION (1:1 por usuario)
-- ---------------------------------------------------------------------
INSERT INTO direccion (email_usuario, pais, localidad, calle, numero, codigo_postal) VALUES
  ('admin.usa@mundial.com', 'USA',       'New York',    '5th Avenue',  '101', '10001'),
  ('admin.canada@mundial.com', 'Canada', 'Toronto',     'Bay Street',  '100', 'M5J 2N8'),
  ('admin.mexico@mundial.com', 'Mexico', 'Ciudad de Mexico', 'Paseo de la Reforma', '222', '06600'),
  ('func1@mundial.com',     'USA',       'New York',    'Broadway',    '202', '10002'),
  ('func2@mundial.com',     'USA',       'New Jersey',  'Main St',     '303', '07030'),
  ('ana@mail.com',          'Uruguay',   'Montevideo',  '18 de Julio', '1234','11200'),
  ('bruno@mail.com',        'Argentina', 'Buenos Aires','Corrientes',  '500', 'C1043'),
  ('carla@mail.com',        'Uruguay',   'Salto',       'Uruguay',     '77',  '50000');

-- ---------------------------------------------------------------------
-- DOCUMENTO (numero unico, 1:1 por usuario)
-- ---------------------------------------------------------------------
INSERT INTO documento (documento, pais, tipo, email_usuario) VALUES
  ('USA-PAS-1001', 'USA',       'Pasaporte', 'admin.usa@mundial.com'),
  ('CAN-PAS-1002', 'Canada',    'Pasaporte', 'admin.canada@mundial.com'),
  ('MEX-PAS-1003', 'Mexico',    'Pasaporte', 'admin.mexico@mundial.com'),
  ('USA-DNI-2001', 'USA',       'DNI',       'func1@mundial.com'),
  ('USA-DNI-2002', 'USA',       'DNI',       'func2@mundial.com'),
  ('UY-CI-3001',   'Uruguay',   'CI',        'ana@mail.com'),
  ('AR-DNI-4001',  'Argentina', 'DNI',       'bruno@mail.com'),
  ('UY-CI-3002',   'Uruguay',   'CI',        'carla@mail.com');

-- ---------------------------------------------------------------------
-- TELEFONO (1:N por usuario)
-- ---------------------------------------------------------------------
INSERT INTO telefono (numero, email_usuario) VALUES
  ('+1 212 555 0101', 'admin.usa@mundial.com'),
  ('+1 416 555 0102', 'admin.canada@mundial.com'),
  ('+52 55 5555 0103','admin.mexico@mundial.com'),
  ('+598 99 111 222', 'ana@mail.com'),
  ('+598 98 333 444', 'ana@mail.com'),
  ('+54 11 5555 6666','bruno@mail.com'),
  ('+598 99 777 888', 'carla@mail.com');

-- ---------------------------------------------------------------------
-- DISPOSITIVO (cada uno vinculado obligatoriamente a un funcionario)
-- ---------------------------------------------------------------------
INSERT INTO dispositivo (id, device, descripcion, fecha_asignacion, email_funcionario) VALUES
  (1, 'SCAN-01', 'Lector puerta norte', '2026-06-01', 'func1@mundial.com'),
  (2, 'SCAN-02', 'Lector puerta sur',   '2026-06-01', 'func2@mundial.com');

-- ---------------------------------------------------------------------
-- EQUIPO
-- ---------------------------------------------------------------------
INSERT INTO equipo (id, nombre, pais) VALUES
  (1, 'Uruguay',   'Uruguay'),
  (2, 'Argentina', 'Argentina'),
  (3, 'Brasil',    'Brasil'),
  (4, 'Mexico',    'Mexico'),
  (5, 'USA',       'USA');

-- ---------------------------------------------------------------------
-- ESTADIOS SEDE 2026 + SECTORES (CAT 1, CAT 2, CAT 3, CAT 4)
-- La capacidad oficial se distribuye 25% / 30% / 30% / 15%.
-- Como sector.costo_entrada admite un solo valor, se usa el punto medio
-- de cada rango de precios proporcionado.
-- ---------------------------------------------------------------------
INSERT INTO estadio (id, nombre, pais, ciudad) VALUES
  (1,  'New York New Jersey Stadium',    'USA',    'New York / New Jersey'),
  (2,  'Toronto Stadium',                 'Canada', 'Toronto'),
  (3,  'BC Place Vancouver',              'Canada', 'Vancouver'),
  (4,  'Guadalajara Stadium',             'Mexico', 'Guadalajara'),
  (5,  'Mexico City Stadium',             'Mexico', 'Ciudad de Mexico'),
  (6,  'Monterrey Stadium',               'Mexico', 'Monterrey'),
  (7,  'Atlanta Stadium',                 'USA',    'Atlanta'),
  (8,  'Boston Stadium',                  'USA',    'Boston'),
  (9,  'Dallas Stadium',                  'USA',    'Dallas'),
  (10, 'Houston Stadium',                 'USA',    'Houston'),
  (11, 'Kansas City Stadium',             'USA',    'Kansas City'),
  (12, 'Los Angeles Stadium',             'USA',    'Los Angeles'),
  (13, 'Miami Stadium',                   'USA',    'Miami'),
  (14, 'Philadelphia Stadium',            'USA',    'Philadelphia'),
  (15, 'San Francisco Bay Area Stadium',  'USA',    'San Francisco Bay Area'),
  (16, 'Seattle Stadium',                 'USA',    'Seattle');

INSERT INTO sector (id, codigo, capacidad_maxima, costo_entrada, id_estadio) VALUES
  (1, 'CAT 1', 20165, 3495.00, 1),
  (2, 'CAT 2', 24198, 2337.50, 1),
  (3, 'CAT 3', 24198, 1502.50, 1),
  (4, 'CAT 4', 12102, 1045.00, 1);

INSERT INTO sector (codigo, capacidad_maxima, costo_entrada, id_estadio) VALUES
  ('CAT 1', 10759, 1095.00, 2), ('CAT 2', 12911, 787.50, 2), ('CAT 3', 12911, 435.00, 2), ('CAT 4', 6455, 207.50, 2),
  ('CAT 1', 13124, 500.00, 3),  ('CAT 2', 15749, 380.00, 3), ('CAT 3', 15749, 180.00, 3), ('CAT 4', 7875, 115.00, 3),
  ('CAT 1', 11416, 395.00, 4),  ('CAT 2', 13699, 297.50, 4), ('CAT 3', 13699, 137.50, 4), ('CAT 4', 6850, 67.50, 4),
  ('CAT 1', 20206, 1117.50, 5), ('CAT 2', 24247, 800.00, 5), ('CAT 3', 24247, 442.50, 5), ('CAT 4', 12124, 215.00, 5),
  ('CAT 1', 12811, 357.50, 6),  ('CAT 2', 15373, 270.00, 6), ('CAT 3', 15373, 127.50, 6), ('CAT 4', 7686, 82.50, 6),
  ('CAT 1', 17059, 1487.50, 7), ('CAT 2', 20472, 1042.50, 7), ('CAT 3', 20472, 400.00, 7), ('CAT 4', 10236, 240.00, 7),
  ('CAT 1', 16036, 767.50, 8),  ('CAT 2', 19244, 537.50, 8), ('CAT 3', 19244, 312.50, 8), ('CAT 4', 9622, 167.50, 8),
  ('CAT 1', 17662, 1612.50, 9), ('CAT 2', 21194, 1127.50, 9), ('CAT 3', 21194, 437.50, 9), ('CAT 4', 10599, 257.50, 9),
  ('CAT 1', 17194, 500.00, 10), ('CAT 2', 20633, 380.00, 10), ('CAT 3', 20633, 180.00, 10), ('CAT 4', 10317, 115.00, 10),
  ('CAT 1', 17261, 767.50, 11), ('CAT 2', 20713, 537.50, 11), ('CAT 3', 20713, 312.50, 11), ('CAT 4', 10358, 167.50, 11),
  ('CAT 1', 17623, 1677.50, 12), ('CAT 2', 21147, 1202.50, 12), ('CAT 3', 21147, 667.50, 12), ('CAT 4', 10575, 310.00, 12),
  ('CAT 1', 16119, 832.50, 13), ('CAT 2', 19343, 582.50, 13), ('CAT 3', 19343, 340.00, 13), ('CAT 4', 9673, 177.50, 13),
  ('CAT 1', 17081, 542.50, 14), ('CAT 2', 20497, 410.00, 14), ('CAT 3', 20497, 197.50, 14), ('CAT 4', 10249, 122.50, 14),
  ('CAT 1', 17206, 642.50, 15), ('CAT 2', 20648, 482.50, 15), ('CAT 3', 20648, 227.50, 15), ('CAT 4', 10325, 122.50, 15),
  ('CAT 1', 16731, 500.00, 16), ('CAT 2', 20077, 380.00, 16), ('CAT 3', 20077, 180.00, 16), ('CAT 4', 10040, 115.00, 16);

-- ---------------------------------------------------------------------
-- EVENTO (Uruguay vs Argentina) + sectores habilitados (A, B, C)
-- ---------------------------------------------------------------------
INSERT INTO evento (id, fecha, hora, id_estadio, email_admin, id_equipo_local, id_equipo_visitante) VALUES
  (1, '2026-06-20', '17:00:00', 1, 'admin.usa@mundial.com', 1, 2);

INSERT INTO evento_sector (id_evento, id_sector) VALUES
  (1, 1), (1, 2), (1, 3);

-- ---------------------------------------------------------------------
-- FUNCIONARIO_SECTOR_EVENTO (asignacion para CU-04 / CU-05)
--   func1 -> sectores A y B ; func2 -> sector C
-- ---------------------------------------------------------------------
INSERT INTO funcionario_sector_evento (email_funcionario, id_evento, id_sector) VALUES
  ('func1@mundial.com', 1, 1),
  ('func1@mundial.com', 1, 2),
  ('func2@mundial.com', 1, 3);

-- ---------------------------------------------------------------------
-- VENTAS (comision 5%, tasa congelada en comision_aplicada)
--   Venta 1: Ana compra 2 entradas (CAT 1 + CAT 2; +5% de comision)
--   Venta 2: Carla compra 3 entradas en CAT 3 (+5% de comision)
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
  (4, NOW(), NOW(), NULL, NULL,
   'confirmada', 1577.63, 5.00, 'bruno@mail.com', 1),
  (5, NOW(), NOW(), NULL, NOW(),
   'cancelada', 1577.63, 5.00, 'ana@mail.com', 1);

INSERT INTO venta_detalle (id_venta, id_sector, cantidad, precio_unitario) VALUES
  (1, 1, 1, 3495.00),
  (1, 2, 1, 2337.50),
  (2, 3, 3, 1502.50),
  (3, 3, 1, 1502.50),
  (4, 3, 1, 1502.50),
  (5, 3, 1, 1502.50);

-- ---------------------------------------------------------------------
-- ENTRADAS
--   Entrada 1: venta 1 (sector A). Transferida y aceptada -> ahora de Bruno (nro_transferencias=1).
--   Entrada 2: venta 1 (sector B). Validada en puerta -> consumida.
--   Entradas 3,4,5: venta 2 (sector C), propiedad de Carla.
-- ---------------------------------------------------------------------
INSERT INTO entrada (id, estado, nro_transferencias, id_venta, email_propietario, id_evento, id_sector) VALUES
  (1, 'emitida',   1, 1, 'bruno@mail.com', 1, 1),
  (2, 'consumida', 0, 1, 'ana@mail.com',   1, 2),
  (3, 'emitida',   0, 2, 'carla@mail.com', 1, 3),
  (4, 'emitida',   0, 2, 'carla@mail.com', 1, 3),
  (5, 'emitida',   0, 2, 'carla@mail.com', 1, 3),
  (6, 'emitida',   0, 4, 'bruno@mail.com', 1, 3),
  (7, 'cancelada', 0, 5, 'ana@mail.com',   1, 3);

-- ---------------------------------------------------------------------
-- TRANSFERENCIA (CU-03: Ana -> Bruno, aceptada)
-- ---------------------------------------------------------------------
INSERT INTO transferencia (id, fecha_solicitud, fecha_aceptacion, estado, id_entrada, email_emisor, email_receptor) VALUES
  (1, '2026-06-11 10:00:00', '2026-06-11 12:00:00', 'aceptada', 1, 'ana@mail.com', 'bruno@mail.com');

-- ---------------------------------------------------------------------
-- VALIDACION (CU-04: entrada 2, sector B, validada por func1 con dispositivo 1)
-- ---------------------------------------------------------------------
INSERT INTO validacion (id_entrada, codigo_token, id_dispositivo, email_funcionario, fecha_hora) VALUES
  (2, 'TOK-7F3A-20260620-1645', 1, 'func1@mundial.com', '2026-06-20 16:45:00');
