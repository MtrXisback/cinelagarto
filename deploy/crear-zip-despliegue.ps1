param(
    [string]$Salida = ""
)

$ErrorActionPreference = "Stop"
$raiz = Split-Path $PSScriptRoot -Parent

if ([string]::IsNullOrWhiteSpace($Salida)) {
    $Salida = Join-Path (Split-Path $raiz -Parent) "cine-lagarto.zip"
} elseif (-not [System.IO.Path]::IsPathRooted($Salida)) {
    $Salida = Join-Path $raiz $Salida
}

$temp = Join-Path $env:TEMP "cine-lagarto-pack-$(Get-Date -Format 'yyyyMMddHHmmss')"
$excluirDirs = @(
    "node_modules",
    "target",
    "dist",
    "bin",
    ".git",
    ".angular",
    "database-dumps",
    ".metadata",
    "terminals",
    ".idea",
    ".vscode",
    ".settings"
)

if (Test-Path $temp) {
    Remove-Item $temp -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $temp | Out-Null

Write-Host "==> Copiando proyecto (excluyendo carpetas pesadas)..."
$robocopyArgs = @(
    $raiz,
    $temp,
    "/E",
    "/NFL", "/NDL", "/NJH", "/NJS", "/nc", "/ns", "/np"
)
foreach ($dir in $excluirDirs) {
    $robocopyArgs += "/XD"
    $robocopyArgs += $dir
}
$robocopyArgs += "/XF"
$robocopyArgs += ".env"

& robocopy @robocopyArgs | Out-Null
# robocopy exit 0-7 = ok
if ($LASTEXITCODE -gt 7) {
    throw "robocopy fallo con codigo $LASTEXITCODE"
}

$sqlInit = Join-Path $temp "docker\mysql\init\*.sql"
if (-not (Test-Path $sqlInit)) {
    Write-Warning "No hay .sql en docker\mysql\init. Ejecuta antes: .\deploy\preparar-despliegue.ps1 -Docker"
}

if (Test-Path $Salida) {
    Remove-Item $Salida -Force
}

Write-Host "==> Comprimiendo..."
Compress-Archive -Path (Join-Path $temp "*") -DestinationPath $Salida -CompressionLevel Optimal -Force
Remove-Item $temp -Recurse -Force

$tamanoMb = [math]::Round((Get-Item $Salida).Length / 1MB, 2)
Write-Host ""
Write-Host "ZIP listo: $Salida ($tamanoMb MB)"
Write-Host ""
Write-Host "Subir a la VM:"
Write-Host "  scp `"$Salida`" TU_USUARIO@TU_IP:~/"
Write-Host ""
Write-Host "En la VM:"
Write-Host "  unzip ~/cine-lagarto.zip -d DSW-2-Proyecto"
Write-Host "  cd ~/DSW-2-Proyecto && cp .env.example .env && nano .env"
Write-Host "  docker compose up -d --build"