@echo off
cd /d "%~dp0frontend"
echo English Pattern Lab local server: http://localhost:8000
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 -m http.server 8000
) else (
  python -m http.server 8000
)
pause
