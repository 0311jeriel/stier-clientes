# Guarda las dos llaves del programa de avisos como SECRETOS en GitHub (no las muestra en pantalla).
# Después mueve la llave de Firebase de Descargas a avisos\.secretos (carpeta que nunca se sube a GitHub).
$ErrorActionPreference = "Stop"
$env:Path = "C:\Program Files\GitHub CLI;C:\Program Files\Git\cmd;" + $env:Path
$repo = "0311jeriel/stier-clientes"
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$sec = Join-Path $aqui ".secretos"

# 1) Llave de Firebase del proyecto stier-clientes: la más reciente en Descargas (o ya movida a .secretos)
$llave = Get-ChildItem "$env:USERPROFILE\Downloads\stier-clientes-firebase-adminsdk*.json", "$sec\stier-clientes-firebase-adminsdk*.json" -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $llave) { Write-Host "No encontré la llave de Firebase (stier-clientes-firebase-adminsdk...json) en Descargas." -ForegroundColor Red; exit 1 }
Get-Content $llave.FullName -Raw | gh secret set FIREBASE_SA --repo $repo
if ($llave.DirectoryName -ne $sec) { Move-Item $llave.FullName (Join-Path $sec $llave.Name) -Force }
Write-Host "FIREBASE_SA guardado en GitHub" -ForegroundColor Green

# 2) Llave privada de notificaciones
$vapid = Get-Content (Join-Path $sec "vapid.json") -Raw | ConvertFrom-Json
$vapid.privateKey | gh secret set VAPID_PRIVADA --repo $repo
Write-Host "VAPID_PRIVADA guardado en GitHub" -ForegroundColor Green
gh secret list --repo $repo
