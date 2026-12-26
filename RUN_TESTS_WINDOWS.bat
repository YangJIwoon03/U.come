@echo off
cd /d "%~dp0"
echo Running Python tests...
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 -m unittest discover -s tests -v
) else (
  python -m unittest discover -s tests -v
)
echo Running Node tests...
node --test frontend/tests
pause
