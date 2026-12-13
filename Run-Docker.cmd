@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\@playwright\test\cli.js" (
  call npm.cmd install --no-audit --no-fund --no-save
  if errorlevel 1 goto failed
)
node performance\run.cjs
if errorlevel 1 goto failed
pause
exit /b 0
:failed
echo Check the error above. Make sure Docker Desktop and Node.js are running.
pause
exit /b 1
