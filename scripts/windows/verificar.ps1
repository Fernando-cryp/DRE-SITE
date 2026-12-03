# Somente consulta: nao instala nem altera nada.
Write-Host "== Windows =="
Get-CimInstance Win32_OperatingSystem | Format-List Caption, Version, OSArchitecture

foreach ($cmd in "node", "npm", "psql", "docker", "git") {
    $achado = Get-Command $cmd -ErrorAction SilentlyContinue
    if ($achado) { Write-Host "$cmd : encontrado em $($achado.Source)"; & $cmd --version }
    else { Write-Host "$cmd : nao encontrado no PATH" }
}

Write-Host "== Servicos PostgreSQL =="
Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue | Format-Table Name, Status

Write-Host "== Portas 80, 443, 3000 e 5432 em uso =="
Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in 80, 443, 3000, 5432 } |
    Format-Table LocalAddress, LocalPort, OwningProcess
