#!/bin/bash

# PostgreSQL Setup Script for StAIchology Backend
# This script helps set up the PostgreSQL database and user

echo "Setting up PostgreSQL for StAIchology..."

# Check if PostgreSQL is running
if ! systemctl is-active --quiet postgresql; then
    echo "PostgreSQL is not running. Starting PostgreSQL..."
    sudo systemctl start postgresql
    sudo systemctl enable postgresql
fi

# Create database and user
echo "Creating database and user..."
sudo -u postgres psql -c "CREATE DATABASE staichology;" 2>/dev/null || echo "Database 'staichology' already exists"
sudo -u postgres psql -c "CREATE USER staichology WITH PASSWORD 'staichology123';" 2>/dev/null || echo "User 'staichology' already exists"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE staichology TO staichology;"
sudo -u postgres psql -c "ALTER USER staichology CREATEDB;"

echo "PostgreSQL setup complete!"
echo "Database: staichology"
echo "User: staichology"
echo "Password: staichology123"
echo ""
echo "You can now start the FastAPI backend with:"
echo "cd backend && source venv/bin/activate && uvicorn app.main:app --reload"
