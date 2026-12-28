# once everything else is through: the record's highest pictures again, uncut, and the moving light with white covers
Set-Location $PSScriptRoot
while (Get-CimInstance Win32_Process | ? { $_.CommandLine -like '*-File*kit\run.ps1*' }) { Start-Sleep 20 }
foreach ($w in 'top','light') {
  $p = Start-Process '..\blender-5.3.1-windows-x64\blender.exe' -ArgumentList '-b','--factory-startup','--python-exit-code','1','-P','bake2.py','--','vinyls','out\vinyls',$w -WindowStyle Hidden -PassThru -RedirectStandardOutput "out\vinyls-$w.log" -RedirectStandardError "out\vinyls-$w.err"
  $null = $p.Handle; $p.PriorityClass = 'BelowNormal'; $p.WaitForExit(); "$(Get-Date -f HH:mm) vinyls $w $($p.ExitCode)" | Add-Content out\run.log
}
