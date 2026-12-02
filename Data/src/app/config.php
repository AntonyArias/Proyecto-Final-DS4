<?php
$container->set('config_bd', fn() => (object) \App\Services\DatabaseConfig::load());
