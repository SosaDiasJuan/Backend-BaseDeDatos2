-- =====================================================================
-- Sistema de Ticketing - Copa Mundial 2026
-- Script de creacion de base de datos y tablas
-- MER v3 (final) - schema reconciliado
--
-- Cambios respecto de versiones previas (ver "Evolucion del MER" en el informe):
--   * Restaurado numero_legajo (+ UNIQUE) en funcionario (atributo obligatorio
--     de la letra). Removido el fecha_asignacion espurio de funcionario.
--   * Restauradas todas las FK a pais (direccion, documento, equipo, estadio)
--     para garantizar integridad referencial (RNF-D02).
--   * Agregada funcionario_sector_evento: registra la asignacion de funcionarios
--     a sectores por evento, requerida para verificar la regla "el funcionario
--     valido en todos los sectores que se le asignaron".
--   * evento: equipos local/visitante SIN ON UPDATE CASCADE (equipo.id es
--     AUTO_INCREMENT, el cascade era inutil) para poder conservar el CHECK
--     id_equipo_local <> id_equipo_visitante. MySQL 8 no permite CHECK + FK con
--     accion referencial sobre la misma columna (error 3823).
--   * transferencia: se mantiene ON UPDATE CASCADE en emisor/receptor (el email es
--     mutable) y la regla emisor<>receptor se enforce con triggers (ver seccion 20).
--   * Mantenido sector.codigo VARCHAR(10).
-- =====================================================================

DROP DATABASE IF EXISTS bd_mundial_2026;
CREATE DATABASE bd_mundial_2026 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bd_mundial_2026;

-- ---------------------------------------------------------------------
-- 1. PAIS
-- ---------------------------------------------------------------------
CREATE TABLE pais (
  nombre VARCHAR(100) NOT NULL,
  PRIMARY KEY (nombre)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. USUARIO (entidad padre de la jerarquia t,e)
-- ---------------------------------------------------------------------
CREATE TABLE usuario (
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nombre        VARCHAR(100) NOT NULL,
  apellido      VARCHAR(100) NOT NULL,
  rol           ENUM('Administrador','Funcionario','UsuarioGen') NOT NULL,
  PRIMARY KEY (email)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. ADMINPAIS (subtipo de Usuario)
-- ---------------------------------------------------------------------
CREATE TABLE adminpais (
  email_usuario    VARCHAR(255) NOT NULL,
  fecha_asignacion DATE NOT NULL,
  nombre_pais      VARCHAR(100) NOT NULL,
  PRIMARY KEY (email_usuario),
  CONSTRAINT fk_adminpais_usuario FOREIGN KEY (email_usuario)
    REFERENCES usuario(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_adminpais_pais FOREIGN KEY (nombre_pais)
    REFERENCES pais(nombre) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. FUNCIONARIO (subtipo de Usuario)  -- nombre_pais: relacion Pertenece
-- ---------------------------------------------------------------------
CREATE TABLE funcionario (
  email_usuario VARCHAR(255) NOT NULL,
  numero_legajo VARCHAR(30)  NOT NULL,
  nombre_pais   VARCHAR(100) NOT NULL,
  PRIMARY KEY (email_usuario),
  UNIQUE KEY uq_funcionario_legajo (numero_legajo),
  CONSTRAINT fk_funcionario_usuario FOREIGN KEY (email_usuario)
    REFERENCES usuario(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_funcionario_pais FOREIGN KEY (nombre_pais)
    REFERENCES pais(nombre) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. USUARIOGEN (subtipo de Usuario)
-- ---------------------------------------------------------------------
CREATE TABLE usuariogen (
  email_usuario       VARCHAR(255) NOT NULL,
  fecha_registro      DATE NOT NULL,
  estado_verificacion BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (email_usuario),
  CONSTRAINT fk_usuariogen_usuario FOREIGN KEY (email_usuario)
    REFERENCES usuario(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. DIRECCION (debil de Usuario, 1:1)
-- ---------------------------------------------------------------------
CREATE TABLE direccion (
  email_usuario VARCHAR(255) NOT NULL,
  pais          VARCHAR(100) NOT NULL,
  localidad     VARCHAR(100) NOT NULL,
  calle         VARCHAR(150) NOT NULL,
  numero        VARCHAR(20)  NOT NULL,
  codigo_postal VARCHAR(20),
  PRIMARY KEY (email_usuario),
  CONSTRAINT fk_direccion_usuario FOREIGN KEY (email_usuario)
    REFERENCES usuario(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_direccion_pais FOREIGN KEY (pais)
    REFERENCES pais(nombre) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. TELEFONO (debil de Usuario, 1:N)
-- ---------------------------------------------------------------------
CREATE TABLE telefono (
  numero        VARCHAR(30)  NOT NULL,
  email_usuario VARCHAR(255) NOT NULL,
  PRIMARY KEY (numero, email_usuario),
  CONSTRAINT fk_telefono_usuario FOREIGN KEY (email_usuario)
    REFERENCES usuario(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. DOCUMENTO (debil de Usuario, 1:1; numero de documento unico)
-- ---------------------------------------------------------------------
CREATE TABLE documento (
  documento     VARCHAR(50)  NOT NULL,
  pais          VARCHAR(100) NOT NULL,
  tipo          VARCHAR(30)  NOT NULL,
  email_usuario VARCHAR(255) NOT NULL,
  PRIMARY KEY (documento),
  UNIQUE KEY uq_documento_usuario (email_usuario),
  CONSTRAINT fk_documento_usuario FOREIGN KEY (email_usuario)
    REFERENCES usuario(email) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_documento_pais FOREIGN KEY (pais)
    REFERENCES pais(nombre) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. DISPOSITIVO (relacion AsignadoA 1:N hacia Funcionario)
-- ---------------------------------------------------------------------
CREATE TABLE dispositivo (
  id                INT NOT NULL AUTO_INCREMENT,
  device            VARCHAR(100) NOT NULL,
  descripcion       VARCHAR(255),
  fecha_asignacion  DATE,
  email_funcionario VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_dispositivo_funcionario FOREIGN KEY (email_funcionario)
    REFERENCES funcionario(email_usuario) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 10. EQUIPO
-- ---------------------------------------------------------------------
CREATE TABLE equipo (
  id     INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  pais   VARCHAR(100) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_equipo_pais FOREIGN KEY (pais)
    REFERENCES pais(nombre) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 11. ESTADIO
-- ---------------------------------------------------------------------
CREATE TABLE estadio (
  id     INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(150) NOT NULL,
  pais   VARCHAR(100) NOT NULL,
  ciudad VARCHAR(100) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_estadio_pais FOREIGN KEY (pais)
    REFERENCES pais(nombre) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 12. SECTOR (debil de Estadio; id sustituto + unicidad del codigo por estadio)
-- ---------------------------------------------------------------------
CREATE TABLE sector (
  id               INT NOT NULL AUTO_INCREMENT,
  codigo           VARCHAR(10)   NOT NULL,
  capacidad_maxima INT           NOT NULL,
  costo_entrada    DECIMAL(10,2) NOT NULL,
  id_estadio       INT           NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sector_estadio (id_estadio, codigo),
  CONSTRAINT fk_sector_estadio FOREIGN KEY (id_estadio)
    REFERENCES estadio(id) ON UPDATE CASCADE,
  CONSTRAINT chk_sector_capacidad CHECK (capacidad_maxima > 0),
  CONSTRAINT chk_sector_costo CHECK (costo_entrada >= 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 13. EVENTO (Se juega en, Da de alta, es local, es visitante)
--      La no-superposicion de eventos en un mismo estadio se controla en la app.
-- ---------------------------------------------------------------------
CREATE TABLE evento (
  id                  INT NOT NULL AUTO_INCREMENT,
  fecha               DATE NOT NULL,
  hora                TIME NOT NULL,
  id_estadio          INT  NOT NULL,
  email_admin         VARCHAR(255) NOT NULL,
  id_equipo_local     INT  NOT NULL,
  id_equipo_visitante INT  NOT NULL,
  cerrado             BOOLEAN NOT NULL DEFAULT FALSE,
  fecha_cierre        DATETIME NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_evento_estadio   FOREIGN KEY (id_estadio)          REFERENCES estadio(id)              ON UPDATE CASCADE,
  CONSTRAINT fk_evento_admin     FOREIGN KEY (email_admin)         REFERENCES adminpais(email_usuario) ON UPDATE CASCADE,
  -- Sin ON UPDATE CASCADE en los equipos: equipo.id es AUTO_INCREMENT (nunca cambia),
  -- por lo que el cascade era inutil. Quitarlo permite mantener el CHECK de abajo:
  -- MySQL 8 prohibe que una columna este a la vez en un CHECK y en una FK con accion
  -- referencial (error 3823).
  CONSTRAINT fk_evento_local     FOREIGN KEY (id_equipo_local)     REFERENCES equipo(id),
  CONSTRAINT fk_evento_visitante FOREIGN KEY (id_equipo_visitante) REFERENCES equipo(id),
  CONSTRAINT chk_evento_equipos  CHECK (id_equipo_local <> id_equipo_visitante)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 14. EVENTO_SECTOR (agregacion Habilitado; sin atributos propios)
-- ---------------------------------------------------------------------
CREATE TABLE evento_sector (
  id_evento INT NOT NULL,
  id_sector INT NOT NULL,
  PRIMARY KEY (id_evento, id_sector),
  CONSTRAINT fk_es_evento FOREIGN KEY (id_evento) REFERENCES evento(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_es_sector FOREIGN KEY (id_sector) REFERENCES sector(id) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 15. FUNCIONARIO_SECTOR_EVENTO (asignacion de funcionarios a sectores por evento)
--      Permite verificar la regla: el funcionario debe haber validado en todos
--      los sectores a los que fue asignado durante un evento.
-- ---------------------------------------------------------------------
CREATE TABLE funcionario_sector_evento (
  email_funcionario VARCHAR(255) NOT NULL,
  id_evento         INT NOT NULL,
  id_sector         INT NOT NULL,
  PRIMARY KEY (email_funcionario, id_evento, id_sector),
  CONSTRAINT fk_fse_funcionario FOREIGN KEY (email_funcionario)
    REFERENCES funcionario(email_usuario) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_fse_evtsector FOREIGN KEY (id_evento, id_sector)
    REFERENCES evento_sector(id_evento, id_sector) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 16. VENTA (relacion Realiza)
-- ---------------------------------------------------------------------
CREATE TABLE venta (
  id                INT NOT NULL AUTO_INCREMENT,
  fecha             DATETIME NOT NULL,
  fecha_confirmacion DATETIME,
  fecha_pago         DATETIME,
  fecha_cancelacion  DATETIME,
  estado            ENUM('pendiente','confirmada','paga','cancelada') NOT NULL DEFAULT 'pendiente',
  monto_total       DECIMAL(10,2) NOT NULL,
  comision_aplicada DECIMAL(5,2)  NOT NULL,
  email_usuario     VARCHAR(255)  NOT NULL,
  id_evento         INT           NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_venta_usuariogen FOREIGN KEY (email_usuario)
    REFERENCES usuariogen(email_usuario) ON UPDATE CASCADE,
  CONSTRAINT fk_venta_evento FOREIGN KEY (id_evento)
    REFERENCES evento(id) ON UPDATE CASCADE,
  INDEX idx_venta_usuario_estado_evento (email_usuario, estado, id_evento),
  INDEX idx_venta_estado_fechas (estado, fecha, fecha_confirmacion)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 17. VENTA_DETALLE (carrito persistido con precio historico)
-- ---------------------------------------------------------------------
CREATE TABLE venta_detalle (
  id_venta        INT NOT NULL,
  id_sector       INT NOT NULL,
  cantidad        INT NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id_venta, id_sector),
  CONSTRAINT fk_vd_venta FOREIGN KEY (id_venta)
    REFERENCES venta(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_vd_sector FOREIGN KEY (id_sector)
    REFERENCES sector(id) ON UPDATE CASCADE,
  CONSTRAINT chk_vd_cantidad CHECK (cantidad BETWEEN 1 AND 5),
  CONSTRAINT chk_vd_precio CHECK (precio_unitario >= 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 18. ENTRADA (Genera desde Venta, Es propietario, Corresponde a Evento_Sector)
--      Tope de 3 transferencias por entrada (enunciado).
-- ---------------------------------------------------------------------
CREATE TABLE entrada (
  id                 INT NOT NULL AUTO_INCREMENT,
  estado             VARCHAR(20) NOT NULL DEFAULT 'emitida',
  nro_transferencias INT NOT NULL DEFAULT 0,
  id_venta           INT NOT NULL,
  email_propietario  VARCHAR(255) NOT NULL,
  id_evento          INT NOT NULL,
  id_sector          INT NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_entrada_venta       FOREIGN KEY (id_venta)          REFERENCES venta(id)                 ON UPDATE CASCADE,
  CONSTRAINT fk_entrada_propietario FOREIGN KEY (email_propietario) REFERENCES usuariogen(email_usuario) ON UPDATE CASCADE,
  CONSTRAINT fk_entrada_evtsector   FOREIGN KEY (id_evento, id_sector)
    REFERENCES evento_sector(id_evento, id_sector) ON UPDATE CASCADE,
  CONSTRAINT chk_entrada_transf CHECK (nro_transferencias BETWEEN 0 AND 3),
  CONSTRAINT chk_entrada_estado CHECK (estado IN ('emitida','consumida','cancelada')),
  INDEX idx_entrada_evento_sector_estado (id_evento, id_sector, estado)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- TOKEN_ENTRADA (token QR temporal; uno activo por entrada)
-- ---------------------------------------------------------------------
CREATE TABLE token_entrada (
  id_entrada       INT NOT NULL,
  codigo_token     CHAR(36) NOT NULL,
  fecha_expiracion DATETIME NOT NULL,
  PRIMARY KEY (id_entrada),
  UNIQUE KEY uq_token_entrada_codigo (codigo_token),
  CONSTRAINT fk_token_entrada FOREIGN KEY (id_entrada)
    REFERENCES entrada(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 19. TRANSFERENCIA (relacion Sobre una entrada; Envia / Recibe)
-- ---------------------------------------------------------------------
CREATE TABLE transferencia (
  id               INT NOT NULL AUTO_INCREMENT,
  fecha_solicitud  DATETIME NOT NULL,
  fecha_aceptacion DATETIME,
  estado           VARCHAR(20) NOT NULL DEFAULT 'pendiente',
  id_entrada       INT NOT NULL,
  email_emisor     VARCHAR(255) NOT NULL,
  email_receptor   VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_transf_entrada  FOREIGN KEY (id_entrada)     REFERENCES entrada(id)               ON UPDATE CASCADE,
  CONSTRAINT fk_transf_emisor   FOREIGN KEY (email_emisor)   REFERENCES usuariogen(email_usuario) ON UPDATE CASCADE,
  CONSTRAINT fk_transf_receptor FOREIGN KEY (email_receptor) REFERENCES usuariogen(email_usuario) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 20. VALIDACION (relacion Valida; absorbe el codigo del TokenQR aceptado)
--      Una entrada se valida a lo sumo una vez (PK = id_entrada).
-- ---------------------------------------------------------------------
CREATE TABLE validacion (
  id_entrada        INT NOT NULL,
  codigo_token      VARCHAR(255) NOT NULL,
  id_dispositivo    INT NOT NULL,
  email_funcionario VARCHAR(255) NOT NULL,
  fecha_hora        DATETIME NOT NULL,
  PRIMARY KEY (id_entrada),
  CONSTRAINT fk_val_entrada     FOREIGN KEY (id_entrada)        REFERENCES entrada(id)                ON UPDATE CASCADE,
  CONSTRAINT fk_val_dispositivo FOREIGN KEY (id_dispositivo)    REFERENCES dispositivo(id)            ON UPDATE CASCADE,
  CONSTRAINT fk_val_funcionario FOREIGN KEY (email_funcionario) REFERENCES funcionario(email_usuario) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 21. REGLAS DE INTEGRIDAD VIA TRIGGER
--      "email_emisor <> email_receptor" no se puede expresar con CHECK porque ambas
--      columnas son FK con ON UPDATE CASCADE (MySQL error 3823). Aca el cascade SI se
--      mantiene (el email es la PK de usuario y puede cambiar), por lo que la regla
--      se enforce con triggers en vez de un CHECK.
-- ---------------------------------------------------------------------
DELIMITER //

CREATE TRIGGER trg_transf_distintos_ins
BEFORE INSERT ON transferencia
FOR EACH ROW
BEGIN
  IF NEW.email_emisor = NEW.email_receptor THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El emisor y el receptor de una transferencia deben ser distintos';
  END IF;
END//

CREATE TRIGGER trg_transf_distintos_upd
BEFORE UPDATE ON transferencia
FOR EACH ROW
BEGIN
  IF NEW.email_emisor = NEW.email_receptor THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El emisor y el receptor de una transferencia deben ser distintos';
  END IF;
END//

DELIMITER ;
