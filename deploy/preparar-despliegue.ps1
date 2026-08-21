param(
    [string]$Destino = "",
    [switch]$Docker
)

$ErrorActionPreference = "Stop"
$raiz = Split-Path $PSScriptRoot -Parent
if ([string]::IsNullOrWhiteSpace($Destino)) {
    $Destino = Join-Path $raiz "database-dumps"
} elseif (-not [System.IO.Path]::IsPathRooted($Destino)) {
    $Destino = Join-Path $raiz $Destino
}

Write-Host "==> Exportando bases de datos locales..."
& "$raiz\scripts\exportar-bd.ps1" -Destino $Destino

$carpetaDump = Get-ChildItem -Path $Destino -Directory |
    Sort-Object Name -Descending |
    Select-Object -First 1

if ($Docker -and $null -ne $carpetaDump) {
    Write-Host "==> Copiando SQL a docker/mysql/init..."
    & "$PSScriptRoot\docker-prepare-init.ps1" -Carpeta $carpetaDump.FullName
}

Write-Host "==> Compilando frontend (produccion)..."
Push-Location "$raiz\cine-frontend"
npm run build -- --configuration production
Pop-Location

Write-Host ""
if ($Docker) {
    Write-Host "Listo para Docker (VM o local):"
    Write-Host "  - Subir todo el proyecto (incluye docker\mysql\init\*.sql)"
    Write-Host "  - cp .env.example .env  y editar IP / nip.io"
    Write-Host ""
    Write-Host "En la VM:"
    Write-Host "  sudo ./deploy/docker-setup-vm.sh"
    Write-Host "  docker compose up -d --build"
    Write-Host ""
    Write-Host "Guia completa: deploy\DESPLIEGUE-DOCKER.md"
} else {
    Write-Host "Listo para subir a la VM (scripts clasicos):"
    Write-Host "  - Todo el proyecto (o git clone)"
    Write-Host "  - Carpeta database-dumps mas reciente"
    Write-Host "  - Editar deploy/.env con IP y dominio nip.io"
    Write-Host ""
    Write-Host "En la VM:"
    Write-Host "  sudo ./deploy/setup-vm.sh"
    Write-Host "  ./deploy/importar-bd.sh database-dumps/FECHA"
    Write-Host "  ./deploy/build-proyecto.sh"
    Write-Host "  ./deploy/start-servicios.sh"
    Write-Host ""
    Write-Host "O usa Docker: .\deploy\preparar-despliegue.ps1 -Docker"
}