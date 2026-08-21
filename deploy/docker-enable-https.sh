#!/usr/bin/env bash
# Obtiene certificado Let's Encrypt y activa HTTPS en nginx.
# Requisitos: sitio accesible por HTTP, puerto 80 abierto, CINE_HOST en .env
# Uso: ./deploy/docker-enable-https.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$PROJECT_DIR/.env"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "No existe $ENV_FILE — copia .env.example y configura CINE_HOST."
  exit 1
fi

# shellcheck disable=SC1090
source "$ENV_FILE"

CINE_HOST="${CINE_HOST:-}"
CERTBOT_EMAIL="${CERTBOT_EMAIL:-}"

if [[ -z "$CINE_HOST" ]]; then
  echo "Define CINE_HOST en .env (ej. cinelagarto.35.255.64.107.nip.io)"
  exit 1
fi

if [[ -z "$CERTBOT_EMAIL" ]]; then
  echo "Define CERTBOT_EMAIL en .env (correo para Let's Encrypt)"
  exit 1
fi

cd "$PROJECT_DIR"

echo "==> Asegurando nginx en HTTP (para validación ACME)..."
docker compose up -d nginx

echo "==> Solicitando certificado para $CINE_HOST ..."
docker compose run --rm --entrypoint certbot certbot certonly \
  --webroot -w /var/www/certbot \
  -d "$CINE_HOST" \
  --email "$CERTBOT_EMAIL" \
  --agree-tos \
  --no-eff-email \
  --non-interactive

echo "==> Generando configuración SSL de nginx..."
sed "s/__CINE_HOST__/$CINE_HOST/g" "$PROJECT_DIR/docker/nginx/ssl.conf.template" \
  > "$PROJECT_DIR/docker/nginx/ssl.conf"
cp "$PROJECT_DIR/docker/nginx/default-redirect.conf" "$PROJECT_DIR/docker/nginx/default.conf"

echo "==> Recreando nginx con puerto 443..."
docker compose up -d nginx

docker compose exec nginx nginx -t
docker compose exec nginx nginx -s reload

echo ""
echo "HTTPS listo:"
echo "  https://$CINE_HOST"
echo ""
echo "Renovación automática: contenedor certbot en docker compose."