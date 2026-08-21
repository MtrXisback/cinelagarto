#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

if [[ -f "$ENV_FILE" ]]; then
  # shellcheck disable=SC1090
  source "$ENV_FILE"
fi

PROJECT_DIR="${PROJECT_DIR:-$(cd "$SCRIPT_DIR/.." && pwd)}"
cd "$PROJECT_DIR"

export JWT_SECRET="${JWT_SECRET:-CineDswProdSecret2026CambiaEsteValor}"
export SPRING_PROFILES_ACTIVE="${SPRING_PROFILES_ACTIVE:-prod}"

MODULES=(
  ms-cine-discovery
  ms-cine-pelicula
  ms-cine-infrestructura
  ms-cine-funciones
  ms-cine-reservas
  ms-cine-usuarios
  ms-cine-gateway
)

echo "==> Compilando microservicios (Maven)..."
for mod in "${MODULES[@]}"; do
  echo "    $mod"
  (cd "$mod" && mvn -q package -DskipTests)
done

echo "==> Compilando frontend (Angular producción)..."
cd cine-frontend
npm ci --silent
npm run build -- --configuration production
cd "$PROJECT_DIR"

echo "Build completado."
echo "  JARs en: */target/*.jar"
echo "  Web en:  cine-frontend/dist/cine-frontend/browser"