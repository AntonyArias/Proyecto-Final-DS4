<?php
require dirname(__DIR__, 2) . '/vendor/autoload.php';
require __DIR__ . '/environment.php';
if (($_ENV['APP_ENV'] ?? 'local') !== 'production') exit(0);
foreach (['KEY', 'INTERNAL_KEY', 'JWT_REFRESH_KEY'] as $name) {
    if (strlen($_ENV[$name] ?? '') < 32) throw new RuntimeException('Configure una clave persistente de al menos 32 caracteres en ' . $name . '.');
}
$address = $_ENV['API_DATA'] ?? $_ENV['DATA_SERVICE_URL'] ?? '';
if (!filter_var($address, FILTER_VALIDATE_URL) || parse_url($address, PHP_URL_SCHEME) !== 'https') {
    throw new RuntimeException('Configure la URL HTTPS de Data en DATA_SERVICE_URL.');
}
