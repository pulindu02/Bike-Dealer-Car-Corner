# Stops and removes the BIKE DEALER CAR CORNER startup task (data is not touched). Run as Administrator.
param([string]$TaskName = "BIKE DEALER CAR CORNER")
Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
Write-Host "Removed. The data folder was left in place."
