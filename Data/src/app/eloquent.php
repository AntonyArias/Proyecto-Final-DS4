<?php
declare(strict_types=1);

use Illuminate\Database\Capsule\Manager as Capsule;
use Psr\Container\ContainerInterface;

$container->set('eloquent', function(ContainerInterface $c): Capsule{
    $config = $c->get('config_bd');
    $capsule = new Capsule();
    $capsule->addConnection((array) $config);
    $capsule->setAsGlobal();
    $capsule->bootEloquent();
    return $capsule;
});
