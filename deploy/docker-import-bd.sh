#!/usr/bin/env bash
# Importa dumps SQL en el contenedor mysql (si el volumen ya existía).
# Uso: ./deploy/docker-import-bd.sh database-dumps/20260621-1200

set -euo pipefail

CARPETA="${1:-}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

if [[ -f "$SCRIPT_DIR/.env" ]]; then
  # shellcheck disable=SC1090
  source "$SCRIPT_DIR/.env"
fi

if [[ -f "$PROJECT_DIR/.env" ]]; then
  # shellcheck disable=SC1090
  source "$PROJECT_DIR/.env"
fi

DB_PASS="${MYSQL_ROOT_PASSWORD:-mysql}"

if [[ -z "$CARPETA" ]]; then
  echo "Uso: ./deploy/docker-import-bd.sh database-dumps/FECHA"
  exit 1
fi

if [[ -d "$PROJECT_DIR/$CARPETA" ]]; then
  CARPETA="$PROJECT_DIR/$CARPETA"
fi

if [[ ! -d "$CARPETA" ]]; then
  echo "No existe la carpeta: $CARPETA"
  exit 1
fi

cd "$PROJECT_DIR"

if ! docker compose ps --status running mysql | grep -q mysql; then
  echo "El contenedor mysql no está corriendo. Ejecuta: docker compose up -d mysql"
  exit 1
fi

shopt -s nullglob
archivos=("$CARPETA"/*.sql)
if [[ ${#archivos[@]} -eq 0 ]]; then
  echo "No hay archivos .sql en $CARPETA"
  exit 1
fi

echo "Importando ${#archivos[@]} archivos en mysql..."

for archivo in "${archivos[@]}"; do
  echo "  -> $(basename "$archivo")"
  docker compose exec -T mysql mysql -uroot -p"$DB_PASS" <"$archivo"
done

echo "Importación completada."