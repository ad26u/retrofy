# everything, one after the other, quietly
Set-Location $PSScriptRoot
$b = '..\blender-5.3.1-windows-x64\blender.exe'
$jobs = @(); foreach ($e in 'vinyls','tokyo','y2k','aero','ipod') { $jobs += ,@($e,'still') }
foreach ($e in 'vinyls','tokyo','y2k','aero','ipod') { $jobs += ,@($e,'swap,arm,loop,light') }
foreach ($j in $jobs) {
  $p = Start-Process $b -ArgumentList '-b','--factory-startup','--python-exit-code','1','-P','bake2.py','--',$j[0],"out\$($j[0])",$j[1] -WindowStyle Hidden -PassThru -RedirectStandardOutput "out\$($j[0])-$($j[1].Substring(0,2)).log" -RedirectStandardError "out\$($j[0])-$($j[1].Substring(0,2)).err"
  $null = $p.Handle; $p.PriorityClass = 'BelowNormal'; $p.WaitForExit(); "$(Get-Date -f HH:mm) $($j[0]) $($j[1]) $($p.ExitCode)" | Add-Content out\run.log
}
