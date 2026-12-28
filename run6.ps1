# everything that is left. Started on its own (not from another app), so nothing that closes takes it along.
Set-Location $PSScriptRoot
$env:PYTHONUTF8 = 1
function Bake($e, $w) {
  $n = "$e-" + $w.Replace(',','-') + '-6'; $dir = "out\$e"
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
function Pack($e) { $p = Start-Process python -ArgumentList 'pack2.py',"out\$e","final\$e" -WindowStyle Hidden -PassThru -RedirectStandardOutput "out\$e-pack.log" -RedirectStandardError "out\$e-pack.err"; $null = $p.Handle; $p.PriorityClass = 'BelowNormal'; $p }
"$(Get-Date -f HH:mm) RUN6" | Add-Content out\run.log
Bake 'tokyo' 'still'; Bake 'vinyls' 'still'; Bake 'y2k' 'still'
$k = Pack 'tokyo'; Bake 'vinyls' 'top'; Bake 'vinyls' 'light'
$k.WaitForExit(); $k = Pack 'vinyls'; Bake 'aero' 'swap,light'
$k.WaitForExit(); $k = Pack 'y2k'; Bake 'ipod' 'swap,light'
$k.WaitForExit(); (Pack 'aero').WaitForExit(); (Pack 'ipod').WaitForExit()
"$(Get-Date -f HH:mm) PACKED" | Add-Content out\run.log
