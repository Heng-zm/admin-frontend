@echo off
setlocal
npm config set registry https://registry.npmjs.org/
npm config delete proxy >nul 2>nul
npm config delete https-proxy >nul 2>nul
if exist node_modules rmdir /s /q node_modules
if exist package-lock.json del /f package-lock.json
if exist npm-shrinkwrap.json del /f npm-shrinkwrap.json
npm cache clean --force
npm install --registry=https://registry.npmjs.org/ --prefer-online --no-audit --no-fund
if errorlevel 1 exit /b %errorlevel%
npm run dev
