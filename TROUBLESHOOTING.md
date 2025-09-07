# SuperSocial - Issue Resolution Guide

## Common Issues and Solutions

### 1. Import Path Issues ✅ FIXED
**Error**: `Cannot find module '../shared/entities'`

**Solution**: Updated all import paths from `../shared/entities` to `../../shared/entities` in all services.

### 2. TypeScript Configuration Issues ✅ FIXED
**Error**: Missing TypeScript configuration files

**Solution**: Created `tsconfig.json` and `nest-cli.json` files for each backend service.

### 3. Web Frontend Package Issues ✅ FIXED
**Error**: Incorrect dependency organization in package.json

**Solution**: Moved TypeScript types to devDependencies and fixed Zustand persist middleware usage.

### 4. Next.js Configuration Issues ✅ FIXED
**Error**: Deprecated experimental.appDir configuration

**Solution**: Removed experimental.appDir setting and updated API URL defaults.

### 5. Environment Configuration Issues ✅ FIXED
**Error**: Missing environment files

**Solution**: Created `.env` files with proper configuration for development.

## Development Setup Instructions

### Prerequisites
- Node.js 18+
- Docker and Docker Compose
- PostgreSQL 14+ (via Docker)
- Redis 6+ (via Docker)

### Setup Steps

1. **Start Infrastructure Services**
```powershell
docker-compose up -d
```

2. **Install Dependencies**
```powershell
# Run the setup script
.\setup-dev.ps1

# Or manually:
# Backend services
cd backend/auth-service && npm install
cd ../chat-service && npm install
cd ../feed-service && npm install
cd ../media-service && npm install

# Frontend
cd ../../web && npm install
```

3. **Start Services**

Open separate terminals for each service:

**Terminal 1 - Auth Service:**
```powershell
cd backend/auth-service
npm run start:dev
```

**Terminal 2 - Chat Service:**
```powershell
cd backend/chat-service
npm run start:dev
```

**Terminal 3 - Feed Service:**
```powershell
cd backend/feed-service
npm run start:dev
```

**Terminal 4 - Media Service:**
```powershell
cd backend/media-service
npm run start:dev
```

**Terminal 5 - Web Frontend:**
```powershell
cd web
npm run dev
```

### Service URLs
- Web Application: http://localhost:3001
- Auth Service: http://localhost:3001
- Chat Service: http://localhost:3002
- Feed Service: http://localhost:3003
- Media Service: http://localhost:3004
- PostgreSQL: localhost:5432
- Redis: localhost:6379
- MinIO Console: http://localhost:9001

### Troubleshooting Commands

**Check Docker Services:**
```powershell
docker-compose ps
docker-compose logs [service-name]
```

**Reset Database:**
```powershell
docker-compose down -v
docker-compose up -d
```

**Clear Node Modules:**
```powershell
# In each service directory
Remove-Item -Recurse -Force node_modules
npm install
```

**Check Port Usage:**
```powershell
netstat -an | findstr "3001"
netstat -an | findstr "5432"
```

## Fixed Issues Summary

✅ **Import Paths**: All backend services now use correct relative paths to shared entities
✅ **TypeScript Config**: Added proper tsconfig.json for all services
✅ **NestJS Config**: Added nest-cli.json for all services
✅ **Package Dependencies**: Fixed web frontend package.json structure
✅ **Zustand Store**: Updated to use proper persist middleware API
✅ **Next.js Config**: Removed deprecated experimental features
✅ **Environment Variables**: Created proper .env files
✅ **ESLint Config**: Added .eslintrc.json for web frontend
✅ **Docker Setup**: Infrastructure services properly configured

## Development Workflow

1. Make sure Docker services are running
2. Start backend services in development mode
3. Start web frontend
4. Access application at http://localhost:3001
5. Register a new account or login
6. Test chat functionality, posts, and media upload

## Testing the Application

1. **Authentication**: Register → Login → Access dashboard
2. **Chat**: Create chat → Send messages → Test real-time features
3. **Posts**: Create post → Like/comment → View feed
4. **Media**: Upload images → Process and display

## Production Deployment

For production deployment, use the provided Kubernetes manifests:

```bash
kubectl apply -f ops/k8s/base/supersocial.yaml
```

All major issues have been resolved. The application should now start correctly in development mode.