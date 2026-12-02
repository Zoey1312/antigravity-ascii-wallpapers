<#
.SYNOPSIS
  CLI installer for ASCII Wallpapers for Antigravity IDE (Windows).

.EXAMPLE
  .\install-ide.ps1

.EXAMPLE
  .\install-ide.ps1 -Action status

.EXAMPLE
  .\install-ide.ps1 -Action uninstall

.EXAMPLE
  .\install-ide.ps1 -Path "$env:LOCALAPPDATA\Programs\Microsoft VS Code"
#>
param(
  [ValidateSet('install', 'uninstall', 'restore', 'status', 'verify')]
  [string]$Action = $(if ($env:ASCII_WALLPAPERS_IDE_ACTION) { $env:ASCII_WALLPAPERS_IDE_ACTION } else { 'install' }),

  [string]$Path = $(if ($env:ANTIGRAVITY_IDE_PATH) { $env:ANTIGRAVITY_IDE_PATH } else { '' })
)

$ErrorActionPreference = 'Stop'

Write-Host ""
Write-Host "ASCII Wallpapers for Antigravity IDE" -ForegroundColor White
Write-Host ""

# 1. Check Node.js 18+
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  Write-Host "Error: Node.js 18 or newer is required, but 'node' was not found." -ForegroundColor Red
  Write-Host "Install via winget: winget install OpenJS.NodeJS.LTS" -ForegroundColor Yellow
  Write-Host "Or download from:   https://nodejs.org" -ForegroundColor Yellow
  exit 1
}

$nodeMajor = [int](& node -p "process.versions.node.split('.')[0]")
if ($nodeMajor -lt 18) {
  $nodeVer = & node -v
  Write-Host "Error: Node.js 18+ is required (found $nodeVer). Please upgrade Node.js." -ForegroundColor Red
  exit 1
}

# 2. Resolve local repo folder
$workDir = $PSScriptRoot
if (-not $workDir -or -not (Test-Path (Join-Path $workDir 'manage-ide-wallpapers.cjs'))) {
  $workDir = (Get-Location).Path
}
$scriptPath = Join-Path $workDir 'manage-ide-wallpapers.cjs'
if (-not (Test-Path $scriptPath)) {
  Write-Host "Error: Could not find manage-ide-wallpapers.cjs in $workDir" -ForegroundColor Red
  exit 1
}

Write-Host "==> Running '$Action'..." -ForegroundColor Cyan
$nodeArgs = @($scriptPath, $Action)
if ($Path) {
  $nodeArgs += $Path
}

& node @nodeArgs
$exitCode = $LASTEXITCODE
if ($exitCode -ne 0) {
  exit $exitCode
}

Write-Host ""
if ($Action -eq 'install') {
  Write-Host "Done! Restart or Reload Window in Antigravity IDE, then click Themes (or press Ctrl+Alt+W)." -ForegroundColor Green
} elseif ($Action -in @('uninstall', 'restore')) {
  Write-Host "Done! Restart or Reload Window in Antigravity IDE to return to stock appearance." -ForegroundColor Green
}
