param(
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$raiz = Split-Path $PSScriptRoot -Parent
$logDir = Join-Path $PSScriptRoot "logs"
$pidDir = Join-Path $PSScriptRoot "pids"
New-Item -ItemType Directory -Force -Path $logDir, $pidDir | Out-Null

$env:JWT_SECRET = if ($env:JWT_SECRET) { $env:JWT_SECRET } else { "CineDswProdSecret2026CambiaEsteValor" }
$env:SPRING_PROFILES_ACTIVE = if ($env:SPRING_PROFILES_ACTIVE) { $env:SPRING_PROFILES_ACTIVE } else { "prod" }

$modulos = @(
    "ms-cine-discovery",
    "ms-cine-pelicula",
    "ms-cine-infrestructura",
    "ms-cine-funciones",
    "ms-cine-reservas",
    "ms-cine-usuarios",
    "ms-cine-gateway"
)

function Start-Servicio {
    param(
        [string]$Nombre,
        [string]$Carpeta,
        [int]$EsperaSegundos = 0
    )

    $jar = Get-ChildItem (Join-Path $raiz "$Carpeta\target\*.jar") -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -notlike "*original*" } |
        Select-Object -First 1

    if (-not $jar) {
        throw "No hay JAR en $Carpeta. Ejecuta: .\deploy\build-proyecto.ps1"
    }

    $pidFile = Join-Path $pidDir "$Nombre.pid"
    if (Test-Path $pidFile) {
        $oldPid = Get-Content $pidFile -ErrorAction SilentlyContinue
        if ($oldPid -and (Get-Process -Id $oldPid -ErrorAction SilentlyContinue)) {
            Write-Host "$Nombre ya está en ejecución (PID $oldPid)."
            return
        }
    }

    $logFile = Join-Path $logDir "$Nombre.log"
    $workDir = Join-Path $raiz $Carpeta
    Write-Host "Iniciando $Nombre..."
    $cmd = "java -jar `"$($jar.FullName)`" 1>> `"$logFile`" 2>&1"
    $proc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c", $cmd `
        -WorkingDirectory $workDir -WindowStyle Hidden -PassThru
    $proc.Id | Out-File -FilePath $pidFile -Encoding ascii -NoNewline

    if ($EsperaSegundos -gt 0) {
        Write-Host "    Esperando ${EsperaSegundos}s..."
        Start-Sleep -Seconds $EsperaSegundos
    }
}

if (-not $SkipBuild) {
    Write-Host "==> Compilando microservicios..."
    foreach ($mod in $modulos) {
        Write-Host "    $mod"
        Push-Location (Join-Path $raiz $mod)
        mvn -q package -DskipTests
        if ($LASTEXITCODE -ne 0) { throw "Fallo build en $mod" }
        Pop-Location
    }
}

Write-Host "==> Levantando backend Cine Lagarto..."
Start-Servicio -Nombre "discovery" -Carpeta "ms-cine-discovery" -EsperaSegundos 20
Start-Servicio -Nombre "pelicula" -Carpeta "ms-cine-pelicula"
Start-Servicio -Nombre "infra" -Carpeta "ms-cine-infrestructura"
Start-Servicio -Nombre "funciones" -Carpeta "ms-cine-funciones"
Start-Servicio -Nombre "reservas" -Carpeta "ms-cine-reservas"
Start-Servicio -Nombre "usuarios" -Carpeta "ms-cine-usuarios"
Write-Host "    Esperando microservicios (25s)..."
Start-Sleep -Seconds 25
Start-Servicio -Nombre "gateway" -Carpeta "ms-cine-gateway" -EsperaSegundos 15

Write-Host ""
Write-Host "Backend iniciado. Logs en deploy\logs\"
Write-Host "Gateway: http://localhost:8080/cine/peliculas"
Write-Host "Eureka:  http://localhost:8761"