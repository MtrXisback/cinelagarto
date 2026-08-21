#!/usr/bin/env bash
# Restaura HTTPS tras un rebuild de nginx que pisó ssl.conf / default.conf.
# No vuelve a pedir certificado si ya existe en el volumen de certbot.
# Uso: ./deploy/docker-restore-https.sh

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

if [[ -z "$CINE_HOST" ]]; then
  echo "Define CINE_HOST en .env (ej. cinelagarto.35.255.64.107.nip.io)"
  exit 1
fi

cd "$PROJECT_DIR"

CERT_DIR="/etc/letsencrypt/live/$CINE_HOST"
if ! docker compose exec -T nginx test -f "$CERT_DIR/fullchain.pem" 2>/dev/null; then
  echo "No hay certificado en $CERT_DIR"
  echo "Ejecuta primero: ./deploy/docker-enable-https.sh"
  exit 1
fi

echo "==> Restaurando configuración SSL para $CINE_HOST ..."
sed "s/__CINE_HOST__/$CINE_HOST/g" "$PROJECT_DIR/docker/nginx/ssl.conf.template" \
  > "$PROJECT_DIR/docker/nginx/ssl.conf"
cp "$PROJECT_DIR/docker/nginx/default-redirect.conf" "$PROJECT_DIR/docker/nginx/default.conf"

docker compose up -d nginx
docker compose exec nginx nginx -t
docker compose exec nginx nginx -s reload

echo ""
echo "HTTPS restaurado:"
echo "  https://$CINE_HOST"