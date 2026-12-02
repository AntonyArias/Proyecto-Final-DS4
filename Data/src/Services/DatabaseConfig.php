<?php
declare(strict_types=1);
namespace App\Services;

final class DatabaseConfig {
    public static function load(): array {
        foreach (['DB_HOST', 'DB_USERNAME', 'DB_PASSWORD', 'DB_NAME'] as $name) {
            if (!isset($_ENV[$name]) || $_ENV[$name] === '') throw new \RuntimeException('Falta configurar ' . $name . '.', 503);
        }
        foreach (['DB_HOST', 'DB_NAME'] as $name) {
            if (preg_match('/[;\s\x00]/', $_ENV[$name])) throw new \RuntimeException('Configuración inválida: ' . $name . '.', 503);
        }
        $port = filter_var($_ENV['DB_PORT'] ?? '3306', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 65535]]);
        if ($port === false) throw new \RuntimeException('DB_PORT debe estar entre 1 y 65535.', 503);
        $tls = filter_var($_ENV['DB_SSL'] ?? 'false', FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($tls === null) throw new \RuntimeException('DB_SSL debe ser true o false.', 503);
        if (($_ENV['RENDER'] ?? '') === 'true' && !$tls) throw new \RuntimeException('El despliegue en Render requiere DB_SSL=true.', 503);
        $options = [\PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION, \PDO::ATTR_TIMEOUT => 5];
        if ($tls) {
            $ca = $_ENV['DB_SSL_CA'] ?? '';
            if (!$ca || !is_file($ca) || !is_readable($ca)) throw new \RuntimeException('DB_SSL_CA debe apuntar al certificado CA legible del proveedor.', 503);
            $options[\PDO::MYSQL_ATTR_SSL_CA] = $ca;
            $options[\PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
        }
        return ['driver' => 'mysql', 'host' => $_ENV['DB_HOST'], 'port' => $port,
            'username' => $_ENV['DB_USERNAME'], 'password' => $_ENV['DB_PASSWORD'], 'database' => $_ENV['DB_NAME'],
            'charset' => 'utf8mb4', 'collation' => 'utf8mb4_unicode_ci', 'prefix' => '', 'options' => $options];
    }

    public static function pdo(#[\SensitiveParameter] array $config): \PDO {
        return new \PDO("mysql:host={$config['host']};port={$config['port']};dbname={$config['database']};charset={$config['charset']}",
            $config['username'], $config['password'], $config['options']);
    }
}
