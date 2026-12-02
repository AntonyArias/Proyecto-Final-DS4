#!/bin/sh
set -eu
export PORT="${PORT:-80}"
case "$PORT" in ''|*[!0-9]*) echo 'PORT debe ser un entero.' >&2; exit 1;; esac
if [ "$PORT" -lt 1 ] || [ "$PORT" -gt 65535 ]; then echo 'PORT fuera de rango.' >&2; exit 1; fi
export BUSINESS_URL="${BUSINESS_URL:-http://webnegocio}"
BUSINESS_URL="${BUSINESS_URL%/}"
case "$BUSINESS_URL" in http://*|https://*) ;; *) echo 'BUSINESS_URL debe usar HTTP o HTTPS.' >&2; exit 1;; esac
export BUSINESS_AUTHORITY="${BUSINESS_URL#*://}"
if ! printf '%s' "$BUSINESS_AUTHORITY" | grep -Eq '^[a-zA-Z0-9][a-zA-Z0-9._-]*(:[0-9]{1,5})?$'; then
    echo 'BUSINESS_URL debe contener solo el origen del servicio, sin ruta ni credenciales.' >&2; exit 1
fi
export BUSINESS_HOST="${BUSINESS_AUTHORITY%%:*}"
DNS_RESOLVERS="$(awk '$1 == "nameserver" && $2 !~ /:/ {printf "%s ", $2}' /etc/resolv.conf)"
if [ -z "$DNS_RESOLVERS" ]; then echo 'No hay resolvedor DNS IPv4 disponible.' >&2; exit 1; fi
export DNS_RESOLVERS
envsubst '${PORT} ${BUSINESS_URL} ${BUSINESS_AUTHORITY} ${BUSINESS_HOST} ${DNS_RESOLVERS}' \
    < /etc/nginx/minquartia.conf.template > /etc/nginx/conf.d/default.conf
nginx -t
