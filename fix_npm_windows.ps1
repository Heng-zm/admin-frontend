# Bot Admin Frontend - Windows npm repair script
# Use when npm tries to download from a wrong/internal registry or Vite is not installed.

$ErrorActionPreference = "Continue"

Write-Host "\n[1/7] Forcing npm public registry..." -ForegroundColor Cyan
npm config set registry https://registry.npmjs.org/
npm config delete proxy 2>$null
npm config delete https-proxy 2>$null
npm config delete cafile 2>$null

Write-Host "\n[2/7] Writing project .npmrc..." -ForegroundColor Cyan
@"
registry=https://registry.npmjs.org/
audit=false
fund=false
prefer-online=true
strict-ssl=true
"@ | Set-Content -Encoding UTF8 .npmrc

Write-Host "\n[3/7] Closing stale install state..." -ForegroundColor Cyan
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

Write-Host "\n[4/7] Removing node_modules and lockfiles..." -ForegroundColor Cyan
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
Remove-Item -Force npm-shrinkwrap.json -ErrorAction SilentlyContinue

Write-Host "\n[5/7] Cleaning npm cache..." -ForegroundColor Cyan
npm cache clean --force

Write-Host "\n[6/7] Installing from public npm registry..." -ForegroundColor Cyan
npm install --registry=https://registry.npmjs.org/ --prefer-online --no-audit --no-fund
if ($LASTEXITCODE -ne 0) {
  Write-Host "\nInstall failed. Check your internet/VPN/proxy and run: npm config list" -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host "\n[7/7] Verifying Vite..." -ForegroundColor Cyan
npx vite --version
if ($LASTEXITCODE -ne 0) {
  Write-Host "\nVite verification failed. Try reopening PowerShell as Administrator." -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host "\nDone. Run: npm run dev" -ForegroundColor Green
