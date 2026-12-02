#!/bin/sh
set -eu
PORT="${PORT:-80}"
case "$PORT" in ''|*[!0-9]*) echo 'PORT debe ser un entero.' >&2; exit 1;; esac
if [ "$PORT" -lt 1 ] || [ "$PORT" -gt 65535 ]; then echo 'PORT fuera de rango.' >&2; exit 1; fi
php /var/www/html/src/app/check-runtime.php
sed -ri "s/^Listen [0-9]+/Listen ${PORT}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf
exec docker-php-entrypoint "$@"
