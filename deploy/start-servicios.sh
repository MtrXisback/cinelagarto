#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

if [[ -f "$ENV_FILE" ]]; then
  # shellcheck disable=SC1090
  source "$ENV_FILE"
fi

PROJECT_DIR="${PROJECT_DIR:-$(cd "$SCRIPT_DIR/.." && pwd)}"
LOG_DIR="$SCRIPT_DIR/logs"
PID_DIR="$SCRIPT_DIR/pids"
mkdir -p "$LOG_DIR" "$PID_DIR"

export JWT_SECRET="${JWT_SECRET:-CineDswProdSecret2026CambiaEsteValor}"
export SPRING_PROFILES_ACTIVE="${SPRING_PROFILES_ACTIVE:-prod}"
export MYSQL_ROOT_PASSWORD="${MYSQL_ROOT_PASSWORD:-mysql}"

start_jar() {
  local name="$1"
  local dir="$2"
  local jar
  jar="$(ls -1 "$PROJECT_DIR/$dir"/target/*.jar 2>/dev/null | grep -v 'original' | head -1)"
  if [[ -z "$jar" ]]; then
    echo "No hay JAR en $dir — ejecuta ./deploy/build-proyecto.sh"
    exit 1
  fi
  if [[ -f "$PID_DIR/$name.pid" ]] && kill -0 "$(cat "$PID_DIR/$name.pid")" 2>/dev/null; then
    echo "$name ya está en ejecución."
    return
  fi
  echo "Iniciando $name..."
  nohup java -jar "$jar" >"$LOG_DIR/$name.log" 2>&1 &
  echo $! >"$PID_DIR/$name.pid"
}

echo "==> Levantando Cine Lagarto..."

start_jar discovery ms-cine-discovery
echo "    Esperando Eureka (20s)..."
sleep 20

start_jar pelicula ms-cine-pelicula
start_jar infra ms-cine-infrestructura
start_jar funciones ms-cine-funciones
start_jar reservas ms-cine-reservas
start_jar usuarios ms-cine-usuarios

echo "    Esperando microservicios (25s)..."
sleep 25

start_jar gateway ms-cine-gateway
echo "    Esperando gateway (15s)..."
sleep 15

echo ""
echo "Servicios iniciados. Logs en deploy/logs/"
echo "Comprueba: curl -s http://127.0.0.1:8080/cine/peliculas | head"
if [[ -n "${CINE_HOST:-}" ]]; then
  echo "Sitio: http://${CINE_HOST}"
fi