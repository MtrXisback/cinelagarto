#!/usr/bin/env bash
# Copia dumps SQL a docker/mysql/init para el primer arranque de MySQL.
# Uso: ./deploy/docker-prepare-init.sh database-dumps/20260621-1200

set -euo pipefail

CARPETA="${1:-}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
DEST="$PROJECT_DIR/docker/mysql/init"

if [[ -z "$CARPETA" ]]; then
  echo "Uso: ./deploy/docker-prepare-init.sh database-dumps/FECHA"
  exit 1
fi

if [[ ! -d "$PROJECT_DIR/$CARPETA" && ! -d "$CARPETA" ]]; then
  echo "No existe la carpeta: $CARPETA"
  exit 1
fi

if [[ -d "$PROJECT_DIR/$CARPETA" ]]; then
  CARPETA="$PROJECT_DIR/$CARPETA"
fi

shopt -s nullglob
archivos=("$CARPETA"/*.sql)
if [[ ${#archivos[@]} -eq 0 ]]; then
  echo "No hay archivos .sql en $CARPETA"
  exit 1
fi

mkdir -p "$DEST"
rm -f "$DEST"/*.sql
cp "${archivos[@]}" "$DEST/"

echo "Copiados ${#archivos[@]} archivos a docker/mysql/init/"
echo ""
echo "MySQL solo importa estos .sql la PRIMERA vez que crea el volumen."
echo "Si ya levantaste mysql antes, usa:"
echo "  ./deploy/docker-import-bd.sh $CARPETA"