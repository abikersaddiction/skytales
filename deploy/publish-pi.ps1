param(
    [Parameter(Mandatory = $true)]
    [string]$TargetHost,
    [string]$Configuration = "Release",
    [string]$Runtime = "linux-arm"
)

$ErrorActionPreference = "Stop"

$winTar = Join-Path $env:SystemRoot "System32\tar.exe"
$tarExe = if (Test-Path $winTar) { $winTar } else { "tar" }
$winScp = Join-Path $env:SystemRoot "System32\OpenSSH\scp.exe"
$scpExe = if (Test-Path $winScp) { $winScp } else { "scp" }
$winSsh = Join-Path $env:SystemRoot "System32\OpenSSH\ssh.exe"
$sshExe = if (Test-Path $winSsh) { $winSsh } else { "ssh" }

$repoRoot = Split-Path -Parent $PSScriptRoot
$frontendDir = Join-Path $repoRoot "frontend"
$apiProject = Join-Path $repoRoot "backend\Skytales.Api\Skytales.Api.csproj"
$scenesDir = Join-Path $repoRoot "scenes"
$stagingDir = Join-Path $env:TEMP ("skytales-deploy-" + [guid]::NewGuid().ToString("N"))

try {
    New-Item -ItemType Directory -Force -Path $stagingDir | Out-Null
    $apiOut = Join-Path $stagingDir "api"
    $webOut = Join-Path $stagingDir "www"

    Write-Host "Building frontend..."
    npm --prefix $frontendDir run build
    if ($LASTEXITCODE -ne 0) { throw "Frontend build failed." }

    Write-Host "Publishing backend ($Runtime, self-contained)..."
    dotnet publish $apiProject -c $Configuration -r $Runtime --self-contained true -o $apiOut
    if ($LASTEXITCODE -ne 0) { throw "Backend publish failed." }

    Copy-Item -Path $scenesDir -Destination (Join-Path $apiOut "scenes") -Recurse -Force
    New-Item -ItemType Directory -Force -Path $webOut | Out-Null
    Copy-Item -Path (Join-Path $frontendDir "dist\*") -Destination $webOut -Recurse -Force

    $archivePath = Join-Path $stagingDir "skytales-bundle.tar.gz"
    & $tarExe -czf $archivePath -C $stagingDir api www
    if ($LASTEXITCODE -ne 0) { throw "Packaging failed." }

    Write-Host "Uploading bundle to $TargetHost..."
    & $scpExe $archivePath "${TargetHost}:/tmp/skytales-bundle.tar.gz"
    if ($LASTEXITCODE -ne 0) { throw "Upload failed." }

    $remoteScript = @'
set -euo pipefail
sudo mkdir -p /opt/skytales /var/www/skytales /var/lib/skytales /tmp/skytales-unpack
sudo rm -rf /tmp/skytales-unpack/*
sudo tar -xzf /tmp/skytales-bundle.tar.gz -C /tmp/skytales-unpack
sudo systemctl stop skytales-api || true
sudo rsync -a --delete /tmp/skytales-unpack/api/ /opt/skytales/
sudo rsync -a --delete /tmp/skytales-unpack/www/ /var/www/skytales/
sudo chown -R skytales:skytales /opt/skytales /var/lib/skytales
sudo chmod +x /opt/skytales/Skytales.Api
sudo chown -R root:root /var/www/skytales
sudo chmod -R a+rX /var/www/skytales
sudo rm -rf /tmp/skytales-unpack /tmp/skytales-bundle.tar.gz
sudo systemctl start skytales-api
for i in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:5000/api/health; then
    echo ""
    exit 0
  fi
  sleep 1
done
sudo journalctl -u skytales-api -n 30 --no-pager
exit 1
'@

    $remoteScript | & $sshExe $TargetHost "tr -d '\r' | bash -s"
    if ($LASTEXITCODE -ne 0) { throw "Remote deployment failed." }

    Write-Host "Deployment succeeded."
}
finally {
    if (Test-Path $stagingDir) {
        Remove-Item -Recurse -Force $stagingDir
    }
}
