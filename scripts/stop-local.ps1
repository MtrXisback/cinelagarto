# Script para detener todos los servicios locales de Cine Lagarto
$raiz = Split-Path $PSScriptRoot -Parent
$pidDir = Join-Path $PSScriptRoot "pids"

Write-Host "===============================================" -ForegroundColor Yellow
Write-Host "  Deteniendo servicios de Cine Lagarto..." -ForegroundColor Yellow
Write-Host "===============================================" -ForegroundColor Yellow

if (Test-Path $pidDir) {
    Get-ChildItem $pidDir -Filter "*.pid" | ForEach-Object {
        $pidVal = Get-Content $_.FullName -ErrorAction SilentlyContinue
        $nombre = $_.BaseName
        if ($pidVal) {
            $proc = Get-Process -Id $pidVal -ErrorAction SilentlyContinue
            if ($proc) {
                Write-Host "   [-] Deteniendo $nombre (PID $pidVal)..." -ForegroundColor Yellow
                Stop-Process -Id $pidVal -Force -ErrorAction SilentlyContinue
            }
        }
        Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue
    }
}

# Limpieza adicional por puertos estándar si quedara alguno huérfano
$puertos = @(8761, 8081, 8082, 8083, 8084, 8085, 8080, 4200)
foreach ($p in $puertos) {
    $conn = Get-NetTCPConnection -LocalPort $p -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn -and $conn.OwningProcess) {
        Write-Host "   [-] Liberando puerto $p (PID $($conn.OwningProcess))..." -ForegroundColor Yellow
        Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "===============================================" -ForegroundColor Yellow
Write-Host "  Todos los servicios han sido detenidos." -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Yellow
