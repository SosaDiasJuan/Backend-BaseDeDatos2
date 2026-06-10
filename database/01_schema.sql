-- =====================================================================
-- Sistema de Ticketing - Copa Mundial 2026
-- Script de creacion de base de datos
-- Motor: MySQL 8.0.16+  (InnoDB para claves foraneas; CHECK requiere 8.0.16+)
-- Las tablas se crean en orden de dependencia de FK.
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
  email    VARCHAR(255) NOT NULL,
  nombre   VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  PRIMARY KEY (email)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. ADMINPAIS (subtipo de Usuario)
-- ---------------------------------------------------------------------
CREATE TABLE adminpais (
  email_usuario    VARCHAR(255) NOT NULL,
  fecha_asignacion DATE NOT NULL,
  PRIMARY KEY (email_usuario),
  CONSTRAINT fk_adminpais_usuario FOREIGN KEY (email_usuario)
    REFERENCES usuario(email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. FUNCIONARIO (subtipo de Usuario)  -- nombre_pais: relacion Pertenece
-- ---------------------------------------------------------------------
CREATE TABLE funcionario (
  email_usuario    VARCHAR(255) NOT NULL,
  nombre_pais      VARCHAR(100) NOT NULL,
  fecha_asignacion DATE NOT NULL,
  PRIMARY KEY (email_usuario),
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
    REFERENCES usuario(email) ON DELETE CASCADE ON UPDATE CASCADE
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
    REFERENCES usuario(email) ON DELETE CASCADE ON UPDATE CASCADE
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
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 11. ESTADIO
-- ---------------------------------------------------------------------
CREATE TABLE estadio (
  id     INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(150) NOT NULL,
  pais   VARCHAR(100) NOT NULL,
  ciudad VARCHAR(100) NOT NULL,
  PRIMARY KEY (id)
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
  CONSTRAINT chk_sector_capacidad CHECK (capacidad_maxima > 0)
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
  PRIMARY KEY (id),
  CONSTRAINT fk_evento_estadio   FOREIGN KEY (id_estadio)          REFERENCES estadio(id)              ON UPDATE CASCADE,
  CONSTRAINT fk_evento_admin     FOREIGN KEY (email_admin)         REFERENCES adminpais(email_usuario) ON UPDATE CASCADE,
  CONSTRAINT fk_evento_local     FOREIGN KEY (id_equipo_local)     REFERENCES equipo(id)               ON UPDATE CASCADE,
  CONSTRAINT fk_evento_visitante FOREIGN KEY (id_equipo_visitante) REFERENCES equipo(id)               ON UPDATE CASCADE,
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
-- 15. VENTA (relacion Realiza)
-- ---------------------------------------------------------------------
CREATE TABLE venta (
  id                INT NOT NULL AUTO_INCREMENT,
  fecha             DATETIME NOT NULL,
  estado            ENUM('pendiente','confirmada','paga') NOT NULL DEFAULT 'pendiente',
  monto_total       DECIMAL(10,2) NOT NULL,
  comision_aplicada DECIMAL(5,2)  NOT NULL,
  email_usuario     VARCHAR(255)  NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_venta_usuariogen FOREIGN KEY (email_usuario)
    REFERENCES usuariogen(email_usuario) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 16. ENTRADA (Genera desde Venta, Es propietario, Corresponde a Evento_Sector)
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
  CONSTRAINT chk_entrada_transf CHECK (nro_transferencias BETWEEN 0 AND 3)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 17. TRANSFERENCIA (relacion Sobre una entrada; Envia / Recibe)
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
  CONSTRAINT fk_transf_receptor FOREIGN KEY (email_receptor) REFERENCES usuariogen(email_usuario) ON UPDATE CASCADE,
  CONSTRAINT chk_transf_distintos CHECK (email_emisor <> email_receptor)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 18. VALIDACION (relacion Valida; absorbe el codigo del TokenQR aceptado)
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