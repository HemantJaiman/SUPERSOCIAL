#!/bin/bash

# SuperSocial Development Setup Script

set -e

echo "🚀 Setting up SuperSocial development environment..."

# Check prerequisites
check_prerequisites() {
    echo "Checking prerequisites..."
    
    commands=("docker" "docker-compose" "node" "npm")
    for cmd in "${commands[@]}"; do
        if ! command -v $cmd &> /dev/null; then
            echo "❌ $cmd is not installed. Please install it first."
            exit 1
        fi
    done
    
    echo "✅ All prerequisites are installed"
}

# Start infrastructure services
start_infrastructure() {
    echo "Starting infrastructure services..."
    docker-compose up -d postgres redis minio
    
    echo "Waiting for services to be ready..."
    sleep 10
    
    # Check if services are healthy
    docker-compose ps
}

# Install backend dependencies
setup_backend() {
    echo "Setting up backend services..."
    
    services=("auth-service" "chat-service" "feed-service" "media-service")
    
    for service in "${services[@]}"; do
        echo "Installing dependencies for $service..."
        cd "backend/$service"
        npm install
        cd ../..
    done
}

# Install frontend dependencies
setup_frontend() {
    echo "Setting up frontend..."
    cd web
    npm install
    cd ..
}

# Run database migrations
run_migrations() {
    echo "Running database migrations..."
    cd backend
    npm run migration:run
    cd ..
}

# Start all services
start_services() {
    echo "Starting all services..."
    
    # Start backend services in background
    cd backend/auth-service && npm run start:dev &
    AUTH_PID=$!
    
    cd ../chat-service && npm run start:dev &
    CHAT_PID=$!
    
    cd ../feed-service && npm run start:dev &
    FEED_PID=$!
    
    cd ../media-service && npm run start:dev &
    MEDIA_PID=$!
    
    cd ../../web && npm run dev &
    WEB_PID=$!
    
    cd ..
    
    echo "🎉 All services are starting..."
    echo "📊 Services running with PIDs:"
    echo "   Auth Service: $AUTH_PID"
    echo "   Chat Service: $CHAT_PID"
    echo "   Feed Service: $FEED_PID"
    echo "   Media Service: $MEDIA_PID"
    echo "   Web Frontend: $WEB_PID"
    echo ""
    echo "🌐 Web app will be available at: http://localhost:3001"
    echo "📡 API services running on ports 3001-3004"
    echo ""
    echo "Press Ctrl+C to stop all services"
    
    # Save PIDs for cleanup
    echo "$AUTH_PID $CHAT_PID $FEED_PID $MEDIA_PID $WEB_PID" > .service_pids
    
    # Wait for user input
    read -p "Press Enter to stop all services..."
    
    # Kill all processes
    if [ -f .service_pids ]; then
        kill $(cat .service_pids) 2>/dev/null || true
        rm .service_pids
    fi
}

# Create environment file if it doesn't exist
setup_env() {
    if [ ! -f .env ]; then
        echo "Creating .env file from .env.example..."
        cp .env.example .env
        echo "⚠️  Please edit .env file with your configuration"
    fi
}

# Main execution
main() {
    check_prerequisites
    setup_env
    start_infrastructure
    setup_backend
    setup_frontend
    run_migrations
    start_services
}

# Handle cleanup on script exit
cleanup() {
    echo "🧹 Cleaning up..."
    if [ -f .service_pids ]; then
        kill $(cat .service_pids) 2>/dev/null || true
        rm .service_pids
    fi
    docker-compose down
}

# Set trap for cleanup
trap cleanup EXIT

# Run main function
main