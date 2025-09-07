# SuperSocial - Unified Social Platform

A combined WhatsApp+Instagram+Twitter-style social platform with messaging, feeds, calls, and more.

## Project Structure

```
SuperSocial/
├── backend/          # Microservices backend (NestJS)
├── web/             # Web frontend (Next.js)
├── mobile/          # Mobile app (Flutter)
├── infra/           # Infrastructure as Code (Terraform)
├── ml/              # ML services for recommendations & moderation
├── ops/             # DevOps tools and configurations
└── docs/            # Documentation
```

## Features (MVP)

- ✅ User authentication (email/phone)
- ✅ 1:1 chat with WebSocket real-time messaging
- ✅ Basic group chat
- ✅ Social feed (posts with photos)
- ✅ User profiles
- ✅ Media upload and storage
- ✅ Push notifications
- ✅ Web and mobile clients

## Tech Stack

- **Backend**: NestJS, PostgreSQL, Redis, WebSocket
- **Frontend**: Next.js (React)
- **Mobile**: Flutter
- **Infrastructure**: Docker, Kubernetes
- **Database**: PostgreSQL, Redis
- **Storage**: S3-compatible storage
- **Real-time**: WebSocket, Socket.IO

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Docker and Docker Compose
- PowerShell (Windows)

### Development Setup

1. **Set up environment:**
   ```powershell
   # Environment is already configured in .env
   ```

2. **Start infrastructure:**
   ```powershell
   docker-compose up -d
   ```

3. **Run setup script (Recommended):**
   ```powershell
   .\setup-dev.ps1
   ```

   **Or install dependencies manually:**
   ```powershell
   # Backend services
   cd backend/auth-service && npm install
   cd ../chat-service && npm install  
   cd ../feed-service && npm install
   cd ../media-service && npm install
   
   # Frontend
   cd ../../web && npm install
   ```

4. **Start services (in separate terminals):**
   ```powershell
   # Terminal 1 - Auth Service
   cd backend/auth-service && npm run start:dev
   
   # Terminal 2 - Chat Service  
   cd backend/chat-service && npm run start:dev
   
   # Terminal 3 - Feed Service
   cd backend/feed-service && npm run start:dev
   
   # Terminal 4 - Media Service
   cd backend/media-service && npm run start:dev
   
   # Terminal 5 - Web Frontend
   cd web && npm run dev
   ```

5. **Access the application:**
   - Web App: http://localhost:3001
   - API Services: http://localhost:3001-3004
   - MinIO Console: http://localhost:9001

### Production Deployment

```powershell
# Build and deploy with Docker Compose
docker-compose -f docker-compose.prod.yml up -d

# Or deploy to Kubernetes
kubectl apply -f ops/k8s/base/
```

## Architecture

SuperSocial follows a microservices architecture with the following core services:

- **Auth Service**: User authentication, JWT tokens
- **Chat Service**: Real-time messaging, WebSocket gateway
- **Feed Service**: Posts, timeline, recommendations
- **Media Service**: File uploads, image processing
- **User Service**: Profiles, follows, contacts
- **Notification Service**: Push notifications, in-app alerts

## Development

Each service can be developed independently. See individual README files in each directory for specific setup instructions.

## License

MIT License - see LICENSE file for details.