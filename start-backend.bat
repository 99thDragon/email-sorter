@echo off
title Email Sorter Backend
echo ==========================================
echo    Email Sorter Backend
echo ==========================================
echo.
echo Changing to backend directory...
cd /d "C:\Users\99thDragon\Desktop\AI\email-sorter\backend"
if %errorlevel% neq 0 (
    echo ERROR: Could not find backend directory!
    goto :end
)
echo Current directory: %cd%
echo.
echo Starting server...
echo.
call npm start
echo.
echo ==========================================
echo Server has stopped.
echo ==========================================
:end
echo.
echo Press any key to close this window...
pause >nul
