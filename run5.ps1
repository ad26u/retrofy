# the everyday view, day and night; the rooms wait while it runs
Set-Location $PSScriptRoot
New-Item PAUSE -Force | Out-Null; New-Item -ItemType Directory out\home -Force | Out-Null
foreach ($n in 'vinyls-day','tokyo-day','y2k-day','aero-day','ipod-day','vinyls-night','tokyo-night','y2k-night','aero-night','ipod-night') { for ($t=1; $t -le 5; $t++) {
  $p = Start-Process '..\blender-5.3.1-windows-x64\blender.exe' -ArgumentList '-b','--factory-startup','--python-exit-code','1','-P','home.py','--',$n,'out\home','3584','220' -WindowStyle Hidden -PassThru -RedirectStandardOutput "out\home\$n.log" -RedirectStandardError "out\home\$n.err"
  $null = $p.Handle; $p.PriorityClass = 'BelowNormal'; $ok = $p.WaitForExit(420000); if (-not $ok) { $p.Kill() }
  "$(Get-Date -f HH:mm) home $n try $t $(if ($ok) {$p.ExitCode} else {'stuck'})" | Add-Content out\run.log; if ($ok -and $p.ExitCode -eq 0) { break } } }
Move-Item PAUSE old-pause -Force
"$(Get-Date -f HH:mm) HOME" | Add-Content out\run.log
