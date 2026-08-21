param(
    [Parameter(Mandatory = $true)]
    [string]$Carpeta
)

$ErrorActionPreference = "Stop"
$raiz = Split-Path $PSScriptRoot -Parent
$dest = Join-Path $raiz "docker\mysql\init"

if (-not (Test-Path $Carpeta)) {
    $alt = Join-Path $raiz $Carpeta
    if (Test-Path $alt) {
        $Carpeta = $alt
    } else {
        throw "No existe la carpeta: $Carpeta"
    }
}

$archivos = Get-ChildItem -Path $Carpeta -Filter "*.sql"
if ($archivos.Count -eq 0) {
    throw "No hay archivos .sql en $Carpeta"
}

New-Item -ItemType Directory -Force -Path $dest | Out-Null
Get-ChildItem -Path $dest -Filter "*.sql" | Remove-Item -Force

foreach ($archivo in $archivos) {
    Copy-Item $archivo.FullName -Destination $dest
}

Write-Host "Copiados $($archivos.Count) archivos a docker\mysql\init\"
Write-Host ""
Write-Host "MySQL solo importa estos .sql la PRIMERA vez que crea el volumen."
Write-Host "Si ya levantaste mysql antes, importa con deploy\docker-import-bd.sh en la VM."