-- Estados de cancelación y control de revisión, sin eliminar registros existentes.
SET @cambio_crud = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'solicitudes' AND COLUMN_NAME = 'estado' AND COLUMN_TYPE LIKE '%Cancelada%');
SET @sql_crud = IF(@cambio_crud = 0, 'ALTER TABLE solicitudes MODIFY estado ENUM(''Recibida'',''Cotizada'',''Cancelada'') NOT NULL DEFAULT ''Recibida''', 'SELECT 1');
PREPARE stmt_crud FROM @sql_crud;
EXECUTE stmt_crud;
DEALLOCATE PREPARE stmt_crud;

SET @cambio_crud = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'proyectos' AND COLUMN_NAME = 'estado' AND COLUMN_TYPE LIKE '%Cancelado%');
SET @sql_crud = IF(@cambio_crud = 0, 'ALTER TABLE proyectos MODIFY estado ENUM(''Aprobada'',''En campo'',''Informe entregado'',''Facturada'',''Cancelado'') NOT NULL DEFAULT ''Aprobada''', 'SELECT 1');
PREPARE stmt_crud FROM @sql_crud;
EXECUTE stmt_crud;
DEALLOCATE PREPARE stmt_crud;

SET @cambio_crud = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'visitas' AND COLUMN_NAME = 'revision');
SET @sql_crud = IF(@cambio_crud = 0, 'ALTER TABLE visitas ADD COLUMN revision INT NOT NULL DEFAULT 1', 'SELECT 1');
PREPARE stmt_crud FROM @sql_crud;
EXECUTE stmt_crud;
DEALLOCATE PREPARE stmt_crud;

SET @cambio_crud = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'visitas' AND COLUMN_NAME = 'anulada');
SET @sql_crud = IF(@cambio_crud = 0, 'ALTER TABLE visitas ADD COLUMN anulada BOOLEAN NOT NULL DEFAULT 0', 'SELECT 1');
PREPARE stmt_crud FROM @sql_crud;
EXECUTE stmt_crud;
DEALLOCATE PREPARE stmt_crud;

CREATE TABLE IF NOT EXISTS historial_solicitudes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    solicitud_id INT NOT NULL,
    usuario_id INT,
    accion VARCHAR(30) NOT NULL,
    datos_anteriores JSON,
    datos_nuevos JSON NOT NULL,
    motivo VARCHAR(500),
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (solicitud_id) REFERENCES solicitudes(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX (solicitud_id, id)
);

CREATE TABLE IF NOT EXISTS historial_visitas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visita_id INT NOT NULL,
    usuario_id INT,
    accion VARCHAR(30) NOT NULL,
    datos_anteriores JSON,
    datos_nuevos JSON NOT NULL,
    motivo VARCHAR(500),
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (visita_id) REFERENCES visitas(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX (visita_id, id)
);

