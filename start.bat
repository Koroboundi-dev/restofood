@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Installation des dependances...
  call npm install
)
if not exist dist\index.html (
  echo Construction de l'application React...
  call npm run build
)
echo Demarrage de Restofood (version React)...
node server.mjs
pause
