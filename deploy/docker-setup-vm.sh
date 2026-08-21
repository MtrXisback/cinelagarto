#!/usr/bin/env bash
# Instala Docker en Ubuntu 22.04/24.04 (VM Google Cloud).
# Ejecutar: chmod +x deploy/docker-setup-vm.sh && sudo ./deploy/docker-setup-vm.sh

set -euo pipefail

echo "==> Actualizando paquetes..."
apt-get update -qq
DEBIAN_FRONTEND=noninteractive apt-get upgrade -y -qq

echo "==> Instalando Docker..."
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq \
  ca-certificates \
  curl \
  gnupg \
  lsb-release

if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg
  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
    $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi

systemctl enable docker
systemctl start docker

echo "==> Configurando firewall UFW (22 y 80)..."
if command -v ufw >/dev/null 2>&1; then
  ufw allow OpenSSH
  ufw allow 80/tcp
  echo "y" | ufw enable || true
fi

SUDO_USER_NAME="${SUDO_USER:-$USER}"
if [[ -n "$SUDO_USER_NAME" && "$SUDO_USER_NAME" != "root" ]]; then
  usermod -aG docker "$SUDO_USER_NAME"
  echo ""
  echo "Usuario $SUDO_USER_NAME agregado al grupo docker."
  echo "Cierra sesión SSH y vuelve a entrar para usar docker sin sudo."
fi

echo ""
echo "Docker listo."
echo "Siguiente (como usuario normal, en ~/DSW-2-Proyecto):"
echo "  cp .env.example .env && nano .env"
echo "  ./deploy/docker-prepare-init.sh database-dumps/FECHA"
echo "  docker compose up -d --build"