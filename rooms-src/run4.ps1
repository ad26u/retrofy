# last touches: the switched-off lamp on white covers for the two rooms that were done before it was needed
Set-Location $PSScriptRoot
while (Get-CimInstance Win32_Process | ? { $_.CommandLine -like '*-File*kit\run3.ps1*' }) { Start-Sleep 20 }
foreach ($e in 'vinyls','tokyo','y2k','ipod') { for ($t=1; $t -le 6; $t++) {
  if (Test-Path "out\$e\offw.png") { break }
  $p = Start-Process '..\blender-5.3.1-windows-x64\blender.exe' -ArgumentList '-b','--factory-startup','--python-exit-code','1','-P','bake2.py','--',$e,"out\$e",'still' -WindowStyle Hidden -PassThru -RedirectStandardOutput "out\$e-offw.log" -RedirectStandardError "out\$e-offw.err"
  $null = $p.Handle; $p.PriorityClass = 'BelowNormal'; if (-not $p.WaitForExit(300000)) { $p.Kill() } } }
foreach ($e in 'vinyls','tokyo','y2k','aero','ipod') { $p = Start-Process python -ArgumentList 'pack2.py',"out\$e","final\$e" -WindowStyle Hidden -PassThru -RedirectStandardOutput "out\$e-pack.log" -RedirectStandardError "out\$e-pack.err"; $null = $p.Handle; $p.PriorityClass = 'BelowNormal'; $p.WaitForExit(); "$(Get-Date -f HH:mm) pack $e $($p.ExitCode)" | Add-Content out\run.log }
"$(Get-Date -f HH:mm) PACKED" | Add-Content out\run.log
