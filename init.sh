#!/bin/bash

# ReachInbox Initialization Script
# Run this after environment setup

set -e

echo "🚀 ReachInbox Initialization Script"
echo "===================================="

# Check prerequisites
echo "✓ Checking prerequisites..."

if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 18+"
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "❌ npm not found"
    exit 1
fi

if ! command -v docker &> /dev/null; then
    echo "❌ Docker not found. Please install Docker"
    exit 1
fi

echo "✓ All prerequisites found"
echo ""

# Start Docker services
echo "🐳 Starting Docker services..."
docker-compose up -d

echo "⏳ Waiting for services to be healthy..."
sleep 10

# Check services
if ! docker-compose ps | grep -q "es-onebox.*Up"; then
    echo "❌ Elasticsearch failed to start"
    docker-compose logs es-onebox
    exit 1
fi

if ! docker-compose ps | grep -q "qdrant-onebox.*Up"; then
    echo "❌ Qdrant failed to start"
    docker-compose logs qdrant-onebox
    exit 1
fi

echo "✓ Docker services running"
echo ""

# Install dependencies
echo "📦 Installing npm dependencies..."
npm install

echo "✓ Dependencies installed"
echo ""

# Build TypeScript
echo "🔨 Building TypeScript..."
npm run build

echo "✓ Build complete"
echo ""

# Check .env file
if [ ! -f .env ]; then
    echo "⚠️  .env file not found"
    echo "Creating .env from .env.example..."
    cp .env.example .env
    echo "✓ Please edit .env with your credentials"
else
    echo "✓ .env file exists"
fi

echo ""
echo "✅ Initialization complete!"
echo ""
echo "📋 Next steps:"
echo "1. Edit .env with your email and API credentials"
echo "2. Run: npm run dev"
echo "3. Visit: http://localhost:3000/health"
echo ""
echo "📚 For more info, see: README.md and SETUP_GUIDE.md"
