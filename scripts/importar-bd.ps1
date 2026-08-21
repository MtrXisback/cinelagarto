param(
    [Parameter(Mandatory = $true)]
    [string]$Carpeta,
    [string]$DbHost = "localhost",
    [string]$User = "root",
    [string]$Password = "mysql"
)

$ErrorActionPreference = "Stop"
. "$PSScriptRoot\mysql-utils.ps1"
$mysql = Resolve-MySqlExecutable -Name "mysql"

if (-not (Test-Path $Carpeta)) {
    throw "No existe la carpeta: $Carpeta"
}

$archivos = Get-ChildItem -Path $Carpeta -Filter "*.sql" | Sort-Object Name
if ($archivos.Count -eq 0) {
    throw "No hay archivos .sql en $Carpeta"
}

Write-Host "Importando desde $Carpeta ..."

foreach ($archivo in $archivos) {
    Write-Host "  -> $($archivo.Name)"
    Get-Content $archivo.FullName | & $mysql -h $DbHost -u $User "-p$Password"
    if ($LASTEXITCODE -ne 0) {
        throw "Fallo al importar $($archivo.Name)"
    }
}

Write-Host "Importacion completada."