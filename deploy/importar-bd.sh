#!/usr/bin/env bash
set -euo pipefail

CARPETA="${1:-}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

if [[ -f "$ENV_FILE" ]]; then
  # shellcheck disable=SC1090
  source "$ENV_FILE"
fi

DB_USER="${MYSQL_ROOT_USER:-root}"
DB_PASS="${MYSQL_ROOT_PASSWORD:-mysql}"
DB_HOST="${MYSQL_HOST:-localhost}"

if [[ -z "$CARPETA" ]]; then
  echo "Uso: ./deploy/importar-bd.sh ruta/a/carpeta-con-sql"
  echo "Ej:  ./deploy/importar-bd.sh database-dumps/20260621-1200"
  exit 1
fi

if [[ ! -d "$CARPETA" ]]; then
  echo "No existe la carpeta: $CARPETA"
  exit 1
fi

shopt -s nullglob
archivos=("$CARPETA"/*.sql)
if [[ ${#archivos[@]} -eq 0 ]]; then
  echo "No hay archivos .sql en $CARPETA"
  exit 1
fi

echo "Importando bases desde $CARPETA ..."

for archivo in "${archivos[@]}"; do
  echo "  -> $(basename "$archivo")"
  mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASS" <"$archivo"
done

echo "Importación completada."