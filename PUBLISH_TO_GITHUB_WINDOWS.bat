@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
set "REPO=https://github.com/YangJIwoon03/U.come.git"
where git >nul 2>nul
if errorlevel 1 (
  echo Git is required. Install Git for Windows: https://git-scm.com/downloads/win
  pause
  exit /b 1
)
if not exist .git (
  git init -b main
  if errorlevel 1 goto :failed
  git remote add origin "%REPO%"
  if errorlevel 1 goto :failed
) else (
  for /f "delims=" %%i in ('git remote get-url origin 2^>nul') do set "CURRENT=%%i"
  if not defined CURRENT (
    git remote add origin "%REPO%"
    if errorlevel 1 goto :failed
  ) else (
    if /i not "%CURRENT%"=="%REPO%" (
      echo Existing Git origin is a different repository: %CURRENT%
      echo Stopping to avoid uploading to an unrelated project.
      pause
      exit /b 1
    )
  )
)
git checkout -B main
if errorlevel 1 goto :failed
git add -A
if errorlevel 1 goto :failed
git diff --cached --quiet
if errorlevel 1 (
  git commit -m "English Pattern Lab: deploy-ready frontend and Supabase API"
  if errorlevel 1 (
    echo Could not commit. If Git has no author identity, set git config user.name and user.email.
    goto :failed
  )
)
echo.
echo Uploading to: %REPO%
echo Git Credential Manager may ask you to sign in through the browser.
git push -u origin main
if errorlevel 1 goto :failed
echo SUCCESS: Source code uploaded to GitHub.
echo Continue in GitHub: Settings - Pages - Source - GitHub Actions.
pause
exit /b 0
:failed
echo.
echo Could not upload. Check repository existence, Git sign-in and error messages above.
pause
exit /b 1
