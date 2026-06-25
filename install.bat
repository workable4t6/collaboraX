@echo off
echo Installing CollaboraX dependencies...
call npm install
if errorlevel 1 (
  echo.
  echo FAILED. Install Node.js 18+ from https://nodejs.org then run this again.
  pause
  exit /b 1
)
echo.
echo Done. Next steps:
echo   1. Copy .env.example to .env and set MONGODB_URI and JWT_SECRET
echo   2. Run: npm run dev
echo   3. Open http://localhost:3000
pause
