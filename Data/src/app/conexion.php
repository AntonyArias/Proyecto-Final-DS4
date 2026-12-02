<?php
use Psr\Container\ContainerInterface;
$container->set('base_datos', function(ContainerInterface $container) {
    try {
        $connection = \App\Services\DatabaseConfig::pdo((array) $container->get('config_bd'));
        $connection->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_OBJ);
        return $connection;
    } catch (PDOException $error) {
        throw new RuntimeException('No fue posible conectar con la base de datos.', 503);
    }
});
