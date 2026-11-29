# Installs or updates Mochi on Windows, then opens it. Run it again any time to update.
param(
  [string]$Folder = (Join-Path $env:USERPROFILE 'Mochi'),
  [string]$Repository = 'https://github.com/Idk507/mochi'
)
$ErrorActionPreference = 'Stop'

function Invoke-Step([string]$Title, [scriptblock]$Work) {
  Write-Host "==> $Title"
  & $Work
  if ($LASTEXITCODE -ne 0) { throw "$Title failed (exit $LASTEXITCODE)." }
}

foreach ($tool in 'git', 'node', 'npm') {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
    throw "$tool is needed first. Install Git and Node.js 22.12 or newer, then run this again."
  }
}
$version = [version]((node --version).TrimStart('v'))
if ($version -lt [version]'22.12.0') { throw "Node.js $version is too old. Install 22.12 or newer." }

if (Test-Path (Join-Path $Folder '.git')) {
  # A running copy would keep files in use.
  $cli = Join-Path $Folder 'plugin\dist\cli.js'
  if (Test-Path $cli) { node $cli stop }
  Invoke-Step 'Updating Mochi' { git -C $Folder pull --ff-only }
} else {
  Invoke-Step 'Downloading Mochi' { git clone $Repository $Folder }
}

Set-Location $Folder
Invoke-Step 'Installing packages' { npm install --no-fund --no-audit }
Invoke-Step 'Fetching the desktop runtime' { npx install-electron }
Invoke-Step 'Building' { npm run build }
Invoke-Step 'Starting Mochi' { node plugin\dist\cli.js start }

Write-Host ''
Write-Host 'Mochi is running. Click the speech icon beside the pet to finish connecting Claude.'
