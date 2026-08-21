param(
    [string]$DbHost = "localhost",
    [string]$User = "root",
    [string]$Password = "mysql",
    [string]$Destino = ".\database-dumps"
)

$ErrorActionPreference = "Stop"
. "$PSScriptRoot\mysql-utils.ps1"
$mysqldump = Resolve-MySqlExecutable -Name "mysqldump"

$fecha = Get-Date -Format "yyyyMMdd-HHmm"
$carpeta = Join-Path $Destino $fecha
New-Item -ItemType Directory -Force -Path $carpeta | Out-Null

$bases = @(
    "cine_db",
    "cine_pelicula_db",
    "cine_funciones_db",
    "cine_usuarios_db",
    "cine_reservas_db"
)

Write-Host "Exportando bases a $carpeta ..."

foreach ($db in $bases) {
    $archivo = Join-Path $carpeta "$db.sql"
    Write-Host "  -> $db"
    # --result-file evita que PowerShell corrompa el dump con UTF-16 (rompe MySQL en Docker)
    & $mysqldump -h $DbHost -u $User "-p$Password" --databases $db --routines --triggers "--result-file=$archivo"
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo al exportar $db"
    }
}

Write-Host "Listo. Carpeta: $carpeta"
Write-Host "Sube esos .sql al servidor y ejecuta importar-bd.ps1 alli."