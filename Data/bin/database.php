<?php
declare(strict_types=1);
require dirname(__DIR__) . '/vendor/autoload.php';
require dirname(__DIR__) . '/src/app/environment.php';

function readValue(string $prompt, bool $hidden = false): string {
    fwrite(STDOUT, $prompt);
    if ($hidden) {
        if (!function_exists('posix_isatty') || !posix_isatty(STDIN)) throw new RuntimeException('Use una terminal interactiva con docker run -it.');
        exec('stty -echo', $output, $status);
        if ($status !== 0) throw new RuntimeException('No se pudo ocultar la entrada.');
    }
    try {
        $value = fgets(STDIN);
        if ($value === false) throw new RuntimeException('Entrada cancelada.');
        return rtrim($value, "\r\n");
    } finally { if ($hidden) { exec('stty echo'); fwrite(STDOUT, "\n"); } }
}

$action = $argv[1] ?? 'help';
if (!in_array($action, ['inspect', 'import', 'create-admin'], true)) {
    echo "Acciones: inspect | import | create-admin. Las contraseñas se solicitan en la terminal, sin mostrarlas.\n";
    exit($action === 'help' ? 0 : 1);
}
try {
    if (($_ENV['DB_SSL'] ?? '') !== 'true') throw new RuntimeException('Este procedimiento exige DB_SSL=true.');
    $_ENV['DB_PASSWORD'] = readValue('Contraseña actual de MySQL (oculta): ', true);
    $config = App\Services\DatabaseConfig::load();
    $db = App\Services\DatabaseConfig::pdo($config);
    $tls = $db->query("SHOW SESSION STATUS LIKE 'Ssl_cipher'")->fetch(PDO::FETCH_NUM);
    if (empty($tls[1])) throw new RuntimeException('La conexión no confirmó cifrado TLS.');
    $statement = $db->prepare('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = ?');
    $statement->execute([$config['database']]);
    $tables = (int) $statement->fetchColumn();
    echo 'Base: ' . $config['database'] . '; tablas: ' . $tables . '; TLS: activo; versión: ' . $db->query('SELECT VERSION()')->fetchColumn() . "\n";
    if ($action === 'inspect') exit(0);
    if ($action === 'import') {
        if ($tables !== 0) throw new RuntimeException('La base ya contiene tablas. No se importó ni modificó el esquema.');
        if (readValue('Escriba IMPORTAR ' . $config['database'] . ' para continuar: ') !== 'IMPORTAR ' . $config['database']) throw new RuntimeException('Importación cancelada.');
        $db->exec(file_get_contents(dirname(__DIR__) . '/db_dumb/scriptsv.sql'));
        echo "Esquema y catálogo importados. Las cuentas se crean por separado.\n";
        exit(0);
    }
    if ($tables === 0) throw new RuntimeException('Importe primero el esquema.');
    if ((int) $db->query('SELECT COUNT(*) FROM usuarios WHERE rol_id = 1')->fetchColumn() !== 0) throw new RuntimeException('Ya existe un administrador. No se reemplazaron cuentas.');
    $input = ['username' => readValue('Usuario administrador (8-16 letras minúsculas o números): '),
        'nombre_completo' => readValue('Nombre completo: '), 'email' => readValue('Correo: '),
        'password' => readValue('Contraseña nueva del administrador (oculta): ', true), 'rol_id' => 1, 'activo' => true];
    if ($input['password'] !== readValue('Repita la contraseña (oculta): ', true)) throw new RuntimeException('Las contraseñas no coinciden.');
    $errors = (new App\Validators\UsuarioValidator())->validate($input);
    if ($errors) throw new RuntimeException(implode(' ', $errors));
    $db->beginTransaction();
    $db->query('SELECT id FROM roles WHERE id = 1 FOR UPDATE')->fetchColumn();
    if ((int) $db->query('SELECT COUNT(*) FROM usuarios WHERE rol_id = 1')->fetchColumn() !== 0) throw new RuntimeException('Ya se creó un administrador.');
    $statement = $db->prepare('INSERT INTO usuarios (username,password,nombre_completo,email,rol_id,activo) VALUES (?,?,?,?,1,1)');
    $statement->execute([$input['username'], password_hash($input['password'], PASSWORD_DEFAULT), $input['nombre_completo'], $input['email']]);
    $db->commit();
    echo "Administrador creado. Cree los técnicos desde Usuarios y registre los clientes desde el portal.\n";
} catch (Throwable $error) {
    if (isset($db) && $db->inTransaction()) $db->rollBack();
    $message = $error instanceof PDOException ? 'Falló la operación MySQL (SQLSTATE ' . $error->getCode() . '). Revise conexión, CA, permisos y esquema. No reimporte una base parcialmente creada.' : $error->getMessage();
    fwrite(STDERR, $message . "\n");
    exit(1);
}
