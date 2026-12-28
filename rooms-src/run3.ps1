# everything that is left, one after the other; a render that stands still for three minutes is started again where it stopped
Set-Location $PSScriptRoot
$jobs = @(@('vinyls','arm'),@('tokyo','swap'),@('y2k','swap,loop'),@('aero','swap,light'),@('ipod','swap,light'),@('vinyls','top'),@('vinyls','light'))
foreach ($j in $jobs) {
  $e = $j[0]; $w = $j[1]; $n = "$e-" + $w.Replace(',','-'); $dir = "out\$e"
  for ($try = 1; $try -le 12; $try++) {
    $p = Start-Process '..\blender-5.3.1-windows-x64\blender.exe' -ArgumentList '-b','--factory-startup','--python-exit-code','1','-P','bake2.py','--',$e,$dir,$w -WindowStyle Hidden -PassThru -RedirectStandardOutput "out\$n-$try.log" -RedirectStandardError "out\$n-$try.err"
    $null = $p.Handle; $p.PriorityClass = 'BelowNormal'; $start = Get-Date; $stuck = $false
    while (-not $p.WaitForExit(15000)) {
      if (Test-Path PAUSE) { $start = Get-Date; continue }
      $last = (Get-ChildItem $dir -File -EA SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1).LastWriteTime
      if (-not $last -or $last -lt $start) { $last = $start }
      if (((Get-Date) - $last).TotalSeconds -gt 180) { $stuck = $true; $p.Kill(); $p.WaitForExit(10000) | Out-Null; break }
    }
    "$(Get-Date -f HH:mm) $e $w try $try $(if ($stuck) {'stuck'} else {$p.ExitCode})" | Add-Content out\run.log
    if (-not $stuck -and $p.ExitCode -eq 0) { break }
  }
}
"$(Get-Date -f HH:mm) ALL" | Add-Content out\run.log
