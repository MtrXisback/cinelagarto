#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"
PROJECT_DIR="${PROJECT_DIR:-$(cd "$SCRIPT_DIR/.." && pwd)}"

if [[ -f "$ENV_FILE" ]]; then
  # shellcheck disable=SC1090
  source "$ENV_FILE"
fi

DB_USER="${MYSQL_ROOT_USER:-root}"
DB_PASS="${MYSQL_ROOT_PASSWORD:-mysql}"
DB_HOST="${MYSQL_HOST:-localhost}"
DESTINO="${PROJECT_DIR}/database-dumps"
FECHA="$(date +%Y%m%d-%H%M)"
CARPETA="${DESTINO}/${FECHA}"

mkdir -p "$CARPETA"

bases=(
  cine_db
  cine_pelicula_db
  cine_funciones_db
  cine_usuarios_db
  cine_reservas_db
)

echo "Exportando a $CARPETA ..."

for db in "${bases[@]}"; do
  echo "  -> $db"
  mysqldump -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASS" --databases "$db" --routines --triggers >"$CARPETA/$db.sql"
done

echo "Listo: $CARPETA"