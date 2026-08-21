#!/usr/bin/env bash
# Instalación inicial en Ubuntu 22.04/24.04 (VM Google Cloud).
# Ejecutar: chmod +x deploy/*.sh && sudo ./deploy/setup-vm.sh

set -euo pipefail

echo "==> Actualizando paquetes..."
apt-get update -qq
DEBIAN_FRONTEND=noninteractive apt-get upgrade -y -qq

echo "==> Instalando Java 17, Maven, Node 20, MySQL, Nginx..."
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq \
  openjdk-17-jdk \
  maven \
  nginx \
  mysql-server \
  curl \
  git \
  unzip

if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq nodejs
fi

echo "==> Habilitando MySQL..."
systemctl enable mysql
systemctl start mysql

echo "==> Configurando firewall UFW (puertos 22 y 80)..."
if command -v ufw >/dev/null 2>&1; then
  ufw allow OpenSSH
  ufw allow 80/tcp
  echo "y" | ufw enable || true
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

if [[ ! -f "$ENV_FILE" ]]; then
  cp "$SCRIPT_DIR/env.example" "$ENV_FILE"
  echo ""
  echo "IMPORTANTE: Edita $ENV_FILE con tu IP y dominio nip.io antes de continuar."
  echo "Luego ejecuta: ./deploy/configurar-nginx.sh"
  exit 0
fi

# shellcheck disable=SC1090
source "$ENV_FILE"

bash "$SCRIPT_DIR/configurar-nginx.sh"

echo ""
echo "Setup base listo."
echo "Siguiente: importar BD, compilar y levantar servicios (ver deploy/DESPLIEGUE.md)."