#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Falta $ENV_FILE — copia deploy/env.example a deploy/.env"
  exit 1
fi

# shellcheck disable=SC1090
source "$ENV_FILE"

if [[ -z "${CINE_HOST:-}" || -z "${PROJECT_DIR:-}" ]]; then
  echo "Define CINE_HOST y PROJECT_DIR en deploy/.env"
  exit 1
fi

CONF_SRC="$SCRIPT_DIR/nginx/cine-lagarto.conf"
CONF_DST="/etc/nginx/sites-available/cine-lagarto"

sed -e "s|CINE_HOST|${CINE_HOST}|g" \
    -e "s|PROJECT_DIR|${PROJECT_DIR}|g" \
    "$CONF_SRC" | sudo tee "$CONF_DST" >/dev/null

sudo ln -sf "$CONF_DST" /etc/nginx/sites-enabled/cine-lagarto
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl reload nginx

echo "Nginx configurado para http://${CINE_HOST}"