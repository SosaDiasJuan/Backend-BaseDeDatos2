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
  ('func1@mundial.com',     'func123',   'Pedro',  'Gomez',     'Funcionario'),
  ('func2@mundial.com',     'func123',   'Marta',  'Silva',     'Funcionario'),
  ('ana@mail.com',          'ana123',    'Ana',    'Lopez',     'UsuarioGen'),
  ('bruno@mail.com',        'bruno123',  'Bruno',  'Diaz',      'UsuarioGen'),
  ('carla@mail.com',        'carla123',  'Carla',  'Ramos',     'UsuarioGen');

-- Subtipos
INSERT INTO adminpais (email_usuario, fecha_asignacion) VALUES
  ('admin.usa@mundial.com', '2026-01-15');

INSERT INTO funcionario (email_usuario, numero_legajo, nombre_pais) VALUES
  ('func1@mundial.com', 'F-001', 'USA'),
  ('func2@mundial.com', 'F-002', 'USA');

INSERT INTO usuariogen (email_usuario, fecha_registro, estado_verificacion) VALUES
  ('ana@mail.com',   '2026-03-01', TRUE),
  ('bruno@mail.com', '2026-03-05', TRUE),
  ('carla@mail.com', '2026-03-10', FALSE);

-- ---------------------------------------------------------------------
-- DIRECCION (1:1 por usuario)
-- ---------------------------------------------------------------------
INSERT INTO direccion (email_usuario, pais, localidad, calle, numero, codigo_postal) VALUES
  ('admin.usa@mundial.com', 'USA',       'New York',    '5th Avenue',  '101', '10001'),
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
  ('USA-DNI-2001', 'USA',       'DNI',       'func1@mundial.com'),
  ('USA-DNI-2002', 'USA',       'DNI',       'func2@mundial.com'),
  ('UY-CI-3001',   'Uruguay',   'CI',        'ana@mail.com'),
  ('AR-DNI-4001',  'Argentina', 'DNI',       'bruno@mail.com'),
  ('UY-CI-3002',   'Uruguay',   'CI',        'carla@mail.com');

-- ---------------------------------------------------------------------
-- TELEFONO (1:N por usuario)
-- ---------------------------------------------------------------------
INSERT INTO telefono (numero, email_usuario) VALUES
  ('+598 99 111 222', 'ana@mail.com'),
  ('+598 98 333 444', 'ana@mail.com'),
  ('+54 11 5555 6666','bruno@mail.com'),
  ('+598 99 777 888', 'carla@mail.com'),
  ('+1 212 000 1111', 'admin.usa@mundial.com');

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
-- ESTADIO + SECTORES (A, B, C, D)
-- ---------------------------------------------------------------------
INSERT INTO estadio (id, nombre, pais, ciudad) VALUES
  (1, 'MetLife Stadium', 'USA', 'East Rutherford');

INSERT INTO sector (id, codigo, capacidad_maxima, costo_entrada, id_estadio) VALUES
  (1, 'A', 100, 250.00, 1),
  (2, 'B', 150, 180.00, 1),
  (3, 'C', 200, 120.00, 1),
  (4, 'D',  50, 400.00, 1);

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
--   Venta 1: Ana compra 2 entradas (A=250 + B=180 = 430 ; +5% = 451.50)
--   Venta 2: Carla compra 3 entradas en C (120 c/u = 360 ; +5% = 378.00)
-- ---------------------------------------------------------------------
INSERT INTO venta (id, fecha, estado, monto_total, comision_aplicada, email_usuario) VALUES
  (1, '2026-06-10 14:30:00', 'paga', 451.50, 5.00, 'ana@mail.com'),
  (2, '2026-06-11 09:15:00', 'paga', 378.00, 5.00, 'carla@mail.com');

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
  (5, 'emitida',   0, 2, 'carla@mail.com', 1, 3);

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
