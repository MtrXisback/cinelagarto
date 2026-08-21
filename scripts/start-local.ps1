# Script para iniciar Cine Lagarto en Local
param(
    [switch]$SkipFrontend
)

$ErrorActionPreference = "Stop"
$raiz = Split-Path $PSScriptRoot -Parent
$logDir = Join-Path $PSScriptRoot "logs"
$pidDir = Join-Path $PSScriptRoot "pids"
New-Item -ItemType Directory -Force -Path $logDir, $pidDir | Out-Null

$env:JWT_SECRET = "CineDswDevSecretKey2026SecureStringParaFirmaJwt123"
$env:SPRING_PROFILES_ACTIVE = "default"

function Start-Servicio {
    param(
        [string]$Nombre,
        [string]$Carpeta,
        [int]$Puerto,
        [int]$EsperaSegundos = 0
    )

    $pidFile = Join-Path $pidDir "$Nombre.pid"
    if (Test-Path $pidFile) {
        $oldPid = Get-Content $pidFile -ErrorAction SilentlyContinue
        if ($oldPid -and (Get-Process -Id $oldPid -ErrorAction SilentlyContinue)) {
            Write-Host "   [ok] $Nombre ya esta en ejecucion (PID $oldPid)." -ForegroundColor Yellow
            return
        }
    }

    $jar = Get-ChildItem (Join-Path $raiz "$Carpeta\target\*.jar") -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -notlike "*original*" } |
        Select-Object -First 1

    if (-not $jar) {
        Write-Host "   [!] Compilando $Carpeta..." -ForegroundColor Cyan
        Push-Location (Join-Path $raiz $Carpeta)
        mvn package -DskipTests -q
        Pop-Location
        $jar = Get-ChildItem (Join-Path $raiz "$Carpeta\target\*.jar") -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -notlike "*original*" } |
            Select-Object -First 1
    }

    $logOut = Join-Path $logDir "$Nombre.log"
    $logErr = Join-Path $logDir "$Nombre.err.log"
    $workDir = Join-Path $raiz $Carpeta
    Write-Host "   [+] Iniciando $Nombre (Puerto: $Puerto)..." -ForegroundColor Green
    
    $proc = Start-Process -FilePath "java" `
        -ArgumentList "-jar", "`"$($jar.FullName)`"" `
        -WorkingDirectory $workDir `
        -RedirectStandardOutput $logOut `
        -RedirectStandardError $logErr `
        -WindowStyle Hidden `
        -PassThru
        
    $proc.Id | Out-File -FilePath $pidFile -Encoding ascii -NoNewline

    if ($EsperaSegundos -gt 0) {
        Write-Host "       Esperando ${EsperaSegundos}s para inicializacion..." -ForegroundColor Gray
        Start-Sleep -Seconds $EsperaSegundos
    }
}

Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "  Iniciando Backend Cine Lagarto (Local)" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan

# 1. Discovery (Eureka)
Start-Servicio -Nombre "discovery" -Carpeta "ms-cine-discovery" -Puerto 8761 -EsperaSegundos 15

# 2. Microservicios de Negocio
Start-Servicio -Nombre "pelicula" -Carpeta "ms-cine-pelicula" -Puerto 8081
Start-Servicio -Nombre "infra" -Carpeta "ms-cine-infrestructura" -Puerto 8082
Start-Servicio -Nombre "funciones" -Carpeta "ms-cine-funciones" -Puerto 8083
Start-Servicio -Nombre "reservas" -Carpeta "ms-cine-reservas" -Puerto 8084
Start-Servicio -Nombre "usuarios" -Carpeta "ms-cine-usuarios" -Puerto 8085

Write-Host "       Esperando que los microservicios se registren en Eureka (20s)..." -ForegroundColor Gray
Start-Sleep -Seconds 20

# 3. Gateway
Start-Servicio -Nombre "gateway" -Carpeta "ms-cine-gateway" -Puerto 8080 -EsperaSegundos 10

# 4. Frontend Angular
if (-not $SkipFrontend) {
    Write-Host ""
    Write-Host "   [+] Iniciando Frontend Angular (Puerto: 4200)..." -ForegroundColor Green
    $frontDir = Join-Path $raiz "cine-frontend"
    $frontPidFile = Join-Path $pidDir "frontend.pid"
    $frontLogOut = Join-Path $logDir "frontend.log"
    $frontLogErr = Join-Path $logDir "frontend.err.log"
    $frontProc = Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/c", "npm", "start" `
        -WorkingDirectory $frontDir `
        -RedirectStandardOutput $frontLogOut `
        -RedirectStandardError $frontLogErr `
        -WindowStyle Hidden `
        -PassThru
    $frontProc.Id | Out-File -FilePath $frontPidFile -Encoding ascii -NoNewline
}

Write-Host ""
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "  Servicios iniciados correctamente!" -ForegroundColor Green
Write-Host "  - Frontend Angular: http://localhost:4200" -ForegroundColor White
Write-Host "  - API Gateway:      http://localhost:8080" -ForegroundColor White
Write-Host "  - Eureka Dashboard: http://localhost:8761" -ForegroundColor White
Write-Host "  - Logs en:          scripts/logs/" -ForegroundColor Gray
Write-Host "===============================================" -ForegroundColor Cyan
