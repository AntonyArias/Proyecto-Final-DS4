-- Asociación explícita de solicitudes nuevas con la cuenta autenticada.
-- No reclama ni modifica solicitudes anteriores por coincidencia de correo.
SET @columna_cliente = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'solicitudes' AND COLUMN_NAME = 'cliente_id'
);
SET @sql_cliente = IF(@columna_cliente = 0,
    'ALTER TABLE solicitudes ADD COLUMN cliente_id INT NULL AFTER id', 'SELECT 1');
PREPARE stmt_cliente FROM @sql_cliente;
EXECUTE stmt_cliente;
DEALLOCATE PREPARE stmt_cliente;

SET @fk_cliente = (
    SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'solicitudes'
      AND COLUMN_NAME = 'cliente_id' AND REFERENCED_TABLE_NAME = 'clientes'
);
SET @sql_cliente = IF(@fk_cliente = 0,
    'ALTER TABLE solicitudes ADD CONSTRAINT fk_solicitudes_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id)', 'SELECT 1');
PREPARE stmt_cliente FROM @sql_cliente;
EXECUTE stmt_cliente;
DEALLOCATE PREPARE stmt_cliente;
