@echo off
echo ========================================
echo Cinema QR Inventory System - Setup
echo ========================================
echo.

:: Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.8+ from python.org
    pause
    exit /b 1
)

echo [1/4] Creating virtual environment...
cd backend
if not exist "venv" (
    python -m venv venv
    echo Virtual environment created
) else (
    echo Virtual environment already exists
)

echo.
echo [2/4] Activating virtual environment...
call venv\Scripts\activate

echo.
echo [3/4] Installing Python dependencies...
pip install -r requirements.txt

echo.
echo [4/4] Setup complete!
echo.
echo ========================================
echo NEXT STEPS:
echo ========================================
echo.
echo 1. Update backend\.env with your Supabase service_role key
echo 2. Run Supabase SQL scripts in order:
echo    - supabase\schema.sql
echo    - supabase\rls.sql  
echo    - supabase\triggers.sql
echo.
echo 3. Start backend server:
echo    cd backend
echo    venv\Scripts\activate
echo    python main.py
echo.
echo 4. Start frontend (in new terminal):
echo    cd frontend
echo    python -m http.server 5500
echo.
echo 5. Open browser:
echo    http://localhost:5500
echo.
echo ========================================
pause
