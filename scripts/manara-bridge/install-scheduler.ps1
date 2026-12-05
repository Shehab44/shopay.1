$ErrorActionPreference = "Stop"

$TaskName = "ShopayManaraSync"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$HiddenRunner = Join-Path $ScriptDir "run-sync-hidden.vbs"

if (-not (Test-Path -LiteralPath $HiddenRunner)) {
    throw "Required runner script not found: $HiddenRunner"
}

$Action = New-ScheduledTaskAction `
    -Execute "wscript.exe" `
    -Argument "//B //Nologo `"$HiddenRunner`"" `
    -WorkingDirectory $ScriptDir

$Trigger = New-ScheduledTaskTrigger `
    -Once `
    -At (Get-Date).AddMinutes(1) `
    -RepetitionInterval (New-TimeSpan -Minutes 15)

$Settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 10) `
    -MultipleInstances IgnoreNew

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $Action `
    -Trigger $Trigger `
    -Settings $Settings `
    -Description "SHOPAY <-> Al-Manara Read-Only ERP sync every 15 minutes (hidden background mode)" `
    -Force | Out-Null

Write-Host "======================================================" -ForegroundColor Green
Write-Host "Scheduled Task '$TaskName' installed successfully!" -ForegroundColor Green
Write-Host "Interval: Every 15 minutes (hidden, no console window)"
Write-Host "Runner:   $HiddenRunner"
Write-Host "Log file: $(Join-Path $ScriptDir 'sync.log')"
Write-Host "======================================================" -ForegroundColor Green
