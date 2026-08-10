#!/bin/bash
set -e

echo "=== CodeAtlas AI Local Environment Setup ==="

# 1. Environment file setup
if [ ! -f .env ]; then
  echo "Creating .env configuration file from example..."
  cp .env.example .env
fi

# 2. Virtual environment initialization
echo "Setting up Python virtual environment..."
cd backend
if [ ! -d venv ]; then
  python3 -m venv venv
fi

echo "Installing package dependencies..."
./venv/bin/pip install --upgrade pip
./venv/bin/pip install -r requirements.txt
cd ..

# 3. Frontend package installation
echo "Setting up frontend dependencies..."
cd frontend
npm install
cd ..

echo "=== Setup Completed Successfully! ==="
echo "To start services:"
echo "  1. Run docker-compose: 'docker-compose up -d'"
echo "  2. Run database migrations: 'cd backend && ./venv/bin/alembic upgrade head'"
echo "  3. Start backend API: 'cd backend && ./venv/bin/uvicorn backend.main:app --reload'"
echo "  4. Start frontend app: 'cd frontend && npm run dev'"
