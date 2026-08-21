function Resolve-MySqlExecutable {
    param(
        [Parameter(Mandatory = $true)]
        [ValidateSet("mysql", "mysqldump")]
        [string]$Name
    )

    $cmd = Get-Command $Name -ErrorAction SilentlyContinue
    if ($cmd) {
        return $cmd.Source
    }

    $candidates = [System.Collections.Generic.List[string]]::new()

    foreach ($root in @(
            "C:\Program Files\MySQL",
            "C:\Program Files (x86)\MySQL",
            "C:\xampp\mysql\bin",
            "C:\laragon\bin\mysql"
        )) {
        if (-not (Test-Path $root)) { continue }

        if ($root -like "*\bin") {
            $candidates.Add((Join-Path $root "$Name.exe"))
            continue
        }

        Get-ChildItem $root -Directory -ErrorAction SilentlyContinue | ForEach-Object {
            $candidates.Add((Join-Path $_.FullName "bin\$Name.exe"))
        }
    }

    foreach ($path in ($candidates | Select-Object -Unique)) {
        if (Test-Path $path) {
            return $path
        }
    }

    throw @"
No se encontró $Name.exe.
Instala MySQL (o XAMPP/Laragon) o agrega su carpeta bin al PATH.
Ejemplo: C:\Program Files\MySQL\MySQL Server 8.0\bin
"@
}