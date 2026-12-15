# figma-ego-agent preflight for Windows PowerShell. Read-only: it only checks, never installs.
# Usage: powershell -ExecutionPolicy Bypass -File doctor.ps1 [FontFamily ...]   (default: Pretendard)
# Note: ego-browser writes its output to stderr, hence 2>&1 below.
param([string[]]$Families = @("Pretendard"))
$script:ok = 0; $script:bad = 0
function Pass($m) { Write-Host "  OK   $m"; $script:ok++ }
function Fail($m, $hint) { Write-Host "  FAIL $m"; if ($hint) { Write-Host "       -> $hint" }; $script:bad++ }

Write-Host "[1] ego-browser command"
$cmd = Get-Command ego-browser -ErrorAction SilentlyContinue
if ($cmd) { $v = (($null | & ego-browser --version 2>&1 | Out-String).Trim() -split "`r?`n")[0]; Pass "$($cmd.Source) ($v)" }
else { Fail "ego-browser not found" "Install Ego Lite from lite.ego.app, finish onboarding, then open a NEW PowerShell window" }

Write-Host "[2] ego-browser runtime"
$ready = $false
# `$null |` closes stdin so -e cannot wait on it
if ($cmd) {
  $out = ($null | & ego-browser nodejs -e "console.log('ego-browser ready')" 2>&1 | Out-String)
  if ($out -match "ego-browser ready") { $ready = $true }
}
if ($ready) { Pass "ego-browser ready" } else { Fail "ego-browser nodejs did not answer" "Open the Ego Lite app, then retry" }

Write-Host "[3] ego-browser skill for Claude Code"
$skill = Join-Path $env:USERPROFILE ".claude\skills\ego-browser\SKILL.md"
if (Test-Path $skill) { Pass $skill } else { Fail "$skill missing" "Finish Ego Lite onboarding (lite.ego.app), then restart Claude Code" }

Write-Host "[4] Figma font helper (FigmaAgent) on 127.0.0.1:44950"
$ver = (& curl.exe -s -m 5 -H "Origin: https://www.figma.com" http://127.0.0.1:44950/figma/version 2>$null) -join ""
$agent = $ver -match '"version"'
if ($agent) { Pass "font helper $ver" } else { Fail "no answer from the font helper" "Install the Figma font installer from figma.com/downloads (admin), or open the Figma desktop app" }

Write-Host "[5] fonts visible to the font helper"
if ($agent) {
  $list = (& curl.exe -s -m 10 -H "Origin: https://www.figma.com" http://127.0.0.1:44950/figma/font-files 2>$null) -join ""
  foreach ($f in $Families) {
    if ($list -match ('"family":"' + [regex]::Escape($f) + '"')) { Pass $f }
    else { Fail "$f not found" "Select the $f font files > right-click > 'Install for all users', then reload the Figma tab" }
  }
} else { Write-Host "  SKIP (font helper not running)" }

Write-Host ""
Write-Host "Result: $script:ok OK, $script:bad FAIL"
if ($script:bad -gt 0) { exit 1 }
