<#
  BIKE DEALER CAR CORNER — run the server automatically on Windows Server (no extra software needed).
  Registers a Scheduled Task that starts the server when Windows starts and restarts it if it stops.

  Run in PowerShell **as Administrator**, from the server folder:
      powershell -ExecutionPolicy Bypass -File deploy\windows\install-startup-task.ps1
  Optional: -ServiceUser "DOMAIN\svc-bdcc" -ServicePassword "..."   (default: the built-in SYSTEM account)
#>
param(
  [string]$TaskName = "BIKE DEALER CAR CORNER",
  [string]$ServiceUser = "SYSTEM",
  [string]$ServicePassword = ""
)
$ErrorActionPreference = "Stop"
$serverDir = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { throw "Node.js was not found. Install Node.js 22 LTS (22.13 or newer) or 24 LTS first." }
$ver = & $node -p "process.versions.node"
Write-Host "Node.js $ver at $node"
Write-Host "Server folder: $serverDir"

$action   = New-ScheduledTaskAction -Execute $node -Argument "server.js" -WorkingDirectory $serverDir
$trigger  = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
            -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew
if ($ServiceUser -eq "SYSTEM") {
  $principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Limited
  Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force | Out-Null
} else {
  Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -User $ServiceUser -Password $ServicePassword -RunLevel Limited -Force | Out-Null
}
Start-ScheduledTask -TaskName $TaskName
Start-Sleep -Seconds 3
$port = 8080
$cfgFile = Join-Path $serverDir "config.env"
if (Test-Path $cfgFile) { $line = Select-String -Path $cfgFile -Pattern '^PORT=(\d+)' | Select-Object -First 1; if ($line) { $port = $line.Matches[0].Groups[1].Value } }
Write-Host "Started. Check in a browser on this machine: http://localhost:$port/api/health"
Write-Host "First start: the Admin's one-time password is in $serverDir\data\INITIAL-ADMIN-PASSWORD.txt"
