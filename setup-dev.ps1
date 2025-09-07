# SuperSocial Development Setup Script for Windows PowerShell

Write-Host "🚀 Setting up SuperSocial development environment..." -ForegroundColor Green

# Function to check if a command exists
function Test-CommandExists {
    param($Command)
    try {
        Get-Command $Command -ErrorAction Stop
        return $true
    } catch {
        return $false
    }
}

# Check prerequisites
Write-Host "Checking prerequisites..." -ForegroundColor Yellow

$requiredCommands = @("docker", "node", "npm")
$missingCommands = @()

foreach ($cmd in $requiredCommands) {
    if (-not (Test-CommandExists $cmd)) {
        $missingCommands += $cmd
    }
}

if ($missingCommands.Count -gt 0) {
    Write-Host "❌ Missing required commands: $($missingCommands -join ', ')" -ForegroundColor Red
    Write-Host "Please install these tools first." -ForegroundColor Red
    exit 1
}

Write-Host "✅ All prerequisites are installed" -ForegroundColor Green

# Start infrastructure services
Write-Host "Starting infrastructure services..." -ForegroundColor Yellow
docker-compose up -d

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to start infrastructure services" -ForegroundColor Red
    exit 1
}

Write-Host "Waiting for services to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Check if services are healthy
docker-compose ps

# Install backend dependencies
Write-Host "Setting up backend services..." -ForegroundColor Yellow

$services = @("auth-service", "chat-service", "feed-service", "media-service")

foreach ($service in $services) {
    Write-Host "Installing dependencies for $service..." -ForegroundColor Cyan
    Set-Location "backend/$service"
    
    if (Test-Path "package.json") {
        npm install
        if ($LASTEXITCODE -ne 0) {
            Write-Host "❌ Failed to install dependencies for $service" -ForegroundColor Red
            Set-Location "../.."
            exit 1
        }
    }
    
    Set-Location "../.."
}

# Install frontend dependencies
Write-Host "Setting up frontend..." -ForegroundColor Yellow
Set-Location "web"

if (Test-Path "package.json") {
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to install frontend dependencies" -ForegroundColor Red
        Set-Location ".."
        exit 1
    }
}

Set-Location ".."

Write-Host "🎉 Setup completed successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "To start the development environment:" -ForegroundColor White
Write-Host "1. Start backend services:" -ForegroundColor White
Write-Host "   cd backend/auth-service && npm run start:dev" -ForegroundColor Gray
Write-Host "   cd backend/chat-service && npm run start:dev" -ForegroundColor Gray
Write-Host "   cd backend/feed-service && npm run start:dev" -ForegroundColor Gray
Write-Host "   cd backend/media-service && npm run start:dev" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Start frontend:" -ForegroundColor White
Write-Host "   cd web && npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "🌐 Web app will be available at: http://localhost:3001" -ForegroundColor Green
Write-Host "📡 API services will be available on ports 3001-3004" -ForegroundColor Green