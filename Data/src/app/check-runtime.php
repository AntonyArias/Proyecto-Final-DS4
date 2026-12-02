<?php
require dirname(__DIR__, 2) . '/vendor/autoload.php';
require __DIR__ . '/environment.php';
if (($_ENV['APP_ENV'] ?? 'local') !== 'production') exit(0);
foreach (['KEY', 'INTERNAL_KEY'] as $name) {
    if (strlen($_ENV[$name] ?? '') < 32) throw new RuntimeException('Configure una clave persistente de al menos 32 caracteres en ' . $name . '.');
}
if (!empty($_ENV['DB_SSL_CA_PEM'])) {
    $pem = str_replace("\r\n", "\n", $_ENV['DB_SSL_CA_PEM']);
    if (@openssl_x509_read($pem) === false) throw new RuntimeException('DB_SSL_CA_PEM no contiene un certificado CA válido.');
    $directory = '/var/run/minquartia';
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) throw new RuntimeException('No se pudo preparar el certificado CA.');
    if (file_put_contents($directory . '/ca.pem', $pem, LOCK_EX) === false) throw new RuntimeException('No se pudo escribir el certificado CA.');
    chmod($directory . '/ca.pem', 0644);
}
\App\Services\DatabaseConfig::load();
$driver = $_ENV['EVIDENCE_STORAGE'] ?? 'local';
if ($driver === 'cloudinary') {
    foreach (['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'] as $name) {
        if (empty($_ENV[$name])) throw new RuntimeException('Falta configurar ' . $name . '.');
    }
}
