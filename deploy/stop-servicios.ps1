$pidDir = Join-Path $PSScriptRoot "pids"
if (-not (Test-Path $pidDir)) {
    Write-Host "No hay servicios registrados."
    exit 0
}

Get-ChildItem $pidDir -Filter "*.pid" | ForEach-Object {
    $name = $_.BaseName
    $procId = Get-Content $_.FullName -ErrorAction SilentlyContinue
    if ($procId -and (Get-Process -Id $procId -ErrorAction SilentlyContinue)) {
        Write-Host "Deteniendo $name (PID $procId)..."
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    }
    Remove-Item $_.FullName -Force
}

Write-Host "Servicios detenidos."