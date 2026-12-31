param([string]$Dist = 'dist')
$ErrorActionPreference = 'Stop'
$mp = "$env:ProgramFiles\Windows Defender\MpCmdRun.exe"
$pasta = "$env:LOCALAPPDATA\Programs\Rune Engine"
$exe = "$pasta\RuneEngine.exe"
$erros = 0
function Confere($nome, $ok) {
  if ($ok) { "  ok      $nome" } else { "  FALHOU  $nome"; $script:erros++ }
}
function Instala {
  $p = Start-Process "$baixado\RuneEngine-Instalador.exe" -ArgumentList '--silencioso' -PassThru
  if (-not $p.WaitForExit(90000)) { $p.Kill(); return 99 }
  return $p.ExitCode
}
function Fecha {
  Get-Process RuneEngine* -ErrorAction SilentlyContinue | Stop-Process -Force
  Start-Sleep 2
}

'== Antivírus'
& $mp -SignatureUpdate | Out-Null
$baixado = "$env:USERPROFILE\Downloads\rune-teste"
New-Item -ItemType Directory -Force $baixado | Out-Null
Get-ChildItem $Dist -Filter *.exe | ForEach-Object {
  Copy-Item $_.FullName $baixado -Force
  $f = "$baixado\$($_.Name)"
  Set-Content -Path $f -Stream Zone.Identifier -Value "[ZoneTransfer]`r`nZoneId=3`r`nHostUrl=https://github.com/"
  & $mp -Scan -ScanType 3 -File $f -DisableRemediation | Select-Object -Last 1
  Confere "$($_.Name) limpo no Defender" ($LASTEXITCODE -eq 0)
  Unblock-File $f
}

'== Instalar'
Confere 'instalou' ((Instala) -eq 0)
Confere 'programa no lugar' (Test-Path $exe)
$versao = (Get-Item $exe).VersionInfo.ProductVersion
Confere "versão $versao" ($versao -match '^\d+\.\d+\.\d+$')
$shell = New-Object -ComObject WScript.Shell
$lista = @(Get-Content "$pasta\atalhos.txt" -Encoding UTF8 | Where-Object { $_ })
Confere "3 atalhos ($($lista.Count))" ($lista.Count -eq 3)
foreach ($l in $lista) {
  $a = $shell.CreateShortcut($l)
  Confere "$(Split-Path $l -Leaf) aponta pro programa" ((Test-Path $l) -and $a.TargetPath -eq $exe -and $a.WorkingDirectory -eq $pasta)
}
Confere 'atalho do navegador leva o argumento' (($lista | ForEach-Object { $shell.CreateShortcut($_).Arguments }) -contains '--navegador')
Confere '.rune abre com a Rune' ((Get-Item 'HKCU:\Software\Classes\.rune').GetValue('') -eq 'RuneEngine.Projeto')
Confere 'aparece em Aplicativos instalados' ((Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\RuneEngine').DisplayVersion -eq $versao)

'== Instalar por cima com a Rune aberta'
Start-Process $exe
Start-Sleep 10
$abertas = @(Get-Process RuneEngine -ErrorAction SilentlyContinue).Count
Confere "a Rune abriu ($abertas processos)" ($abertas -gt 0)
Confere 'instalou por cima' ((Instala) -eq 0)
Confere 'instalou por cima de novo, com a antiga ainda presa' ((Instala) -eq 0)
"  antigas: $((Get-ChildItem $pasta -Filter RuneEngine.old*).Name -join ', ')"
Fecha
Start-Process $exe
Start-Sleep 8
Confere 'limpou as antigas ao abrir' (@(Get-ChildItem $pasta -Filter RuneEngine.old*).Count -eq 0)
Fecha

'== Desinstalar'
$p = Start-Process $exe -ArgumentList '--desinstalar', '--silencioso' -PassThru
Confere 'terminou sozinho' ($p.WaitForExit(60000))
Start-Sleep 2
Confere 'pasta apagada' (-not (Test-Path $pasta))
Confere 'atalhos apagados' (@($lista | Where-Object { Test-Path $_ }).Count -eq 0)
Confere 'registro limpo' (-not (Test-Path 'HKCU:\Software\Classes\RuneEngine.Projeto') -and -not (Test-Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\RuneEngine'))

'== O que o Defender viu durante tudo isso'
$visto = @(Get-MpThreatDetection -ErrorAction SilentlyContinue)
Confere "nada ($($visto.Count))" ($visto.Count -eq 0)
$visto | Format-List ThreatID, Resources
if ($erros) { "`n$erros problema(s)"; exit 1 }
"`nTudo certo"
