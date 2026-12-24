@echo off
cd /d "%~dp0"
if not exist .env copy .env.example .env
call npm install
echo.
echo Ouvrez le fichier .env et remplissez les valeurs, puis lancez : npm run seed  puis  npm run dev
pause
