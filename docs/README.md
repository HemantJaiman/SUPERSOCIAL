# SuperSocial - Complete Setup and Usage Guide

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Docker & Docker Compose
- Git

### Development Setup

1. **Clone and setup environment**
```bash
git clone <repository-url> supersocial
cd supersocial
cp .env.example .env
# Edit .env with your configuration
```

2. **Start infrastructure services**
```bash
docker-compose up -d
```

3. **Install dependencies and start services**
```bash
# Option 1: Use the setup script (Linux/Mac)
chmod +x ops/scripts/setup-dev.sh
./ops/scripts/setup-dev.sh

# Option 2: Manual setup
cd backend && npm install
cd ../web && npm install
# Start each service manually
```

4. **Access the application**
- Web App: http://localhost:3001
- API Services: http://localhost:3001-3004
- Database Admin: http://localhost:9001 (MinIO)

## 📁 Project Structure

```
SuperSocial/
├── backend/              # Microservices backend
│   ├── auth-service/     # Authentication & authorization
│   ├── chat-service/     # Real-time messaging
│   ├── feed-service/     # Posts & social feeds
│   ├── media-service/    # File uploads & processing
│   ├── user-service/     # User profiles & relationships
│   ├── notification-service/  # Push notifications
│   └── shared/          # Shared entities & utilities
├── web/                 # Next.js web frontend
├── mobile/              # Flutter mobile app (future)
├── infra/               # Infrastructure as Code
├── ops/                 # DevOps & deployment
├── ml/                  # ML services (future)
└── docs/                # Documentation
```

## 🔧 API Endpoints

### Authentication (`/api/v1/auth/`)
- `POST /register` - User registration
- `POST /login` - User login
- `POST /refresh` - Refresh access token
- `GET /me` - Get current user profile
- `POST /logout` - User logout

### Chat (`/api/v1/chats/`)
- `GET /` - Get user's chats
- `POST /` - Create new chat
- `GET /:id` - Get chat details
- `PUT /:id` - Update chat
- `POST /:id/members` - Add member to chat
- `DELETE /:id/members/:memberId` - Remove member

### Messages (`/api/v1/messages/`)
- `POST /` - Send message
- `GET /chat/:chatId` - Get chat messages
- `PUT /:id` - Edit message
- `DELETE /:id` - Delete message
- `POST /:id/reactions` - Add/remove reaction

### Posts (`/api/v1/posts/`)
- `GET /` - Get posts feed
- `POST /` - Create new post
- `GET /:id` - Get specific post
- `PUT /:id` - Update post
- `DELETE /:id` - Delete post
- `POST /:id/like` - Like/unlike post

### Media (`/api/v1/media/`)
- `POST /upload` - Upload file
- `GET /:id` - Get media file
- `DELETE /:id` - Delete media
- `POST /presigned-url` - Get upload URL

## 🔐 Environment Variables

### Required Configuration
```bash
# Database
DATABASE_URL=postgresql://supersocial:supersocial123@localhost:5432/supersocial
REDIS_URL=redis://localhost:6379

# JWT Secrets
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key

# Storage
MINIO_ENDPOINT=http://localhost:9000
MINIO_ACCESS_KEY=supersocial
MINIO_SECRET_KEY=supersocial123
MINIO_BUCKET=supersocial-media

# External Services (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## 🚢 Deployment

### Production Deployment

1. **Build Docker images**
```bash
docker-compose -f docker-compose.prod.yml build
```

2. **Deploy to Kubernetes**
```bash
kubectl apply -f ops/k8s/base/
```

3. **Set up monitoring**
```bash
kubectl apply -f ops/k8s/monitoring/
```

### Cloud Deployment
- **AWS**: Use EKS with RDS and ElastiCache
- **GCP**: Use GKE with Cloud SQL and Memorystore
- **Azure**: Use AKS with Azure Database and Redis Cache

## 🧪 Testing

### Backend Testing
```bash
cd backend
npm run test          # Unit tests
npm run test:e2e      # End-to-end tests
npm run test:cov      # Coverage report
```

### Frontend Testing
```bash
cd web
npm run test          # Jest tests
npm run lint          # ESLint
npm run type-check    # TypeScript check
```

## 🔍 Monitoring & Observability

### Metrics & Logging
- **Prometheus**: Metrics collection
- **Grafana**: Dashboards and visualization
- **ELK Stack**: Centralized logging (optional)

### Health Checks
- Service health endpoints: `/health`
- Database connection monitoring
- Redis connectivity checks

## 🔒 Security Features

### Implemented Security Measures
- JWT-based authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting on API endpoints
- Input validation and sanitization
- CORS configuration
- File upload validation
- SQL injection prevention (TypeORM)

### Security Best Practices
- Use HTTPS in production
- Implement CSP headers
- Regular security audits
- Keep dependencies updated
- Environment variable management

## 📱 Mobile App (Future)

The mobile app will be built with Flutter and will include:
- Cross-platform iOS/Android support
- Native performance
- Push notifications
- Offline messaging capability
- Camera integration
- Real-time synchronization

## 🤖 AI/ML Features (Future)

Planned AI features include:
- Content recommendation engine
- Automatic content moderation
- Smart notifications
- Image/video analysis
- Language translation
- Sentiment analysis

## 🛠 Development Workflow

### Git Workflow
1. Create feature branch from `develop`
2. Implement feature with tests
3. Create pull request
4. Code review and CI checks
5. Merge to `develop`
6. Deploy to staging
7. Merge to `main` for production

### Code Standards
- TypeScript for type safety
- ESLint + Prettier for formatting
- Conventional commits
- Comprehensive test coverage
- API documentation with OpenAPI

## 🆘 Troubleshooting

### Common Issues

**Database connection errors:**
```bash
# Check if PostgreSQL is running
docker-compose ps postgres
# Reset database
docker-compose down -v && docker-compose up -d
```

**Redis connection issues:**
```bash
# Check Redis status
docker-compose logs redis
# Flush Redis cache
docker-compose exec redis redis-cli FLUSHALL
```

**WebSocket connection problems:**
```bash
# Check chat service logs
docker-compose logs chat-service
# Verify CORS settings
```

### Performance Optimization
- Enable Redis caching
- Optimize database queries
- Use CDN for static assets
- Implement lazy loading
- Add database indexes

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check existing documentation
- Review troubleshooting guide
- Contact the development team

## 🎯 Roadmap

### Phase 1 (Current) - MVP
- ✅ User authentication
- ✅ Real-time chat
- ✅ Social feeds
- ✅ Media uploads
- ✅ Basic security

### Phase 2 - Enhanced Features
- 🔄 Voice/video calls
- 🔄 Stories and reels
- 🔄 Advanced notifications
- 🔄 Mobile apps
- 🔄 E2E encryption

### Phase 3 - Advanced
- 🔄 AI recommendations
- 🔄 Business features
- 🔄 Analytics dashboard
- 🔄 API marketplace
- 🔄 Plugin system

---

**SuperSocial** - Building the future of social communication 🚀