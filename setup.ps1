Write-Host "=== CodeAtlas AI Local Environment Setup ===" -ForegroundColor Green

# 1. Environment file setup
if (-not (Test-Path .env)) {
    Write-Host "Creating .env configuration file from example..." -ForegroundColor Cyan
    Copy-Item .env.example .env
}

# 2. Virtual environment initialization
Write-Host "Setting up Python virtual environment..." -ForegroundColor Cyan
Set-Location backend
if (-not (Test-Path venv)) {
    python -m venv venv
}

Write-Host "Installing package dependencies..." -ForegroundColor Cyan
.\venv\Scripts\pip install --upgrade pip
.\venv\Scripts\pip install -r requirements.txt
Set-Location ..

# 3. Frontend package installation
Write-Host "Setting up frontend dependencies..." -ForegroundColor Cyan
Set-Location frontend
npm install
Set-Location ..

Write-Host "=== Setup Completed Successfully! ===" -ForegroundColor Green
Write-Host "Please ensure local PostgreSQL (with pgvector) and Redis are running on their default ports."
Write-Host "To start services:"
Write-Host "  1. Run database migrations: 'cd backend; .\venv\Scripts\alembic upgrade head'"
Write-Host "  2. Start backend API: 'cd backend; .\venv\Scripts\uvicorn backend.main:app --reload'"
Write-Host "  3. Start frontend app: 'cd frontend; npm run dev'"
