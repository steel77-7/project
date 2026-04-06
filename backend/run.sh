#!/bin/bash

# StAIchology Backend Startup Script

echo "Starting StAIchology Backend..."

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install dependencies if needed
if [ ! -f "venv/pyvenv.cfg" ] || [ "requirements.txt" -nt "venv/pyvenv.cfg" ]; then
    echo "Installing dependencies..."
    pip install -r requirements.txt
fi

# Check if PostgreSQL is running
if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo "PostgreSQL is not running. Please start PostgreSQL and run:"
    echo "sudo systemctl start postgresql"
    echo ""
    echo "Or run the setup script:"
    echo "./setup_postgres.sh"
    exit 1
fi

# Run database migrations
echo "Running database migrations..."
alembic upgrade head

# Start the FastAPI server
echo "Starting FastAPI server..."
echo "API will be available at: http://localhost:8000"
echo "API docs at: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop the server"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
