@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
cd /d "%~dp0"
set "REPO=https://github.com/YangJIwoon03/U.come.git"
set "WORK=%TEMP%\ucome-publish-%RANDOM%-%RANDOM%"
where git >nul 2>nul
if errorlevel 1 (
  echo Git for Windows is required.
  pause
  exit /b 1
)
where robocopy >nul 2>nul
if errorlevel 1 (
  echo robocopy is required.
  pause
  exit /b 1
)
echo Cloning existing GitHub main branch into a temporary folder...
git clone --branch main "%REPO%" "%WORK%"
if errorlevel 1 goto :failed
for %%D in (frontend docs data scripts supabase tests .github) do (
  if exist "%%D\" (
    robocopy "%%D" "%WORK%\%%D" /E /XD __pycache__ node_modules .git .temp .branches /XF *.pyc *.tmp *.zip .env .env.* >nul
    if errorlevel 8 goto :failed
  )
)
for %%F in (README.md CHANGELOG.md .gitignore) do (
  if exist "%%F" copy /Y "%%F" "%WORK%\%%F" >nul
)
cd /d "%WORK%"
git add -A
if errorlevel 1 goto :failed
git diff --cached --quiet
if errorlevel 1 (
  git commit -m "English Pattern Lab: update news reader and Guardian gateway"
  if errorlevel 1 goto :failed
)
echo Publishing to %REPO%...
git push origin main
if errorlevel 1 goto :failed
echo.
echo SUCCESS. GitHub Actions will test and deploy the website.
echo https://github.com/YangJIwoon03/U.come/actions
rmdir /S /Q "%WORK%" >nul 2>nul
pause
exit /b 0
:failed
echo.
echo Upload failed. Existing GitHub source was not forcibly overwritten.
echo Check Git login, author identity and terminal errors above.
pause
exit /b 1
