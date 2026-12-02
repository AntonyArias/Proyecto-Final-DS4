<?php
declare(strict_types=1);
// El entorno del proceso tiene prioridad; .env sigue disponible para desarrollo local.
foreach (getenv() as $name => $value) $_ENV[$name] = $value;
Dotenv\Dotenv::createImmutable(dirname(__DIR__, 2))->safeLoad();
