<?php
declare(strict_types=1);
foreach (getenv() as $name => $value) $_ENV[$name] = $value;
Dotenv\Dotenv::createImmutable(dirname(__DIR__, 2))->safeLoad();
