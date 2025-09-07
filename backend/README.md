# SuperSocial Backend

Microservices backend for SuperSocial platform built with NestJS.

## Architecture

```
backend/
├── gateway/          # API Gateway & Load Balancer
├── auth-service/     # Authentication & Authorization
├── chat-service/     # Real-time messaging & WebSocket
├── feed-service/     # Posts, timeline, recommendations
├── media-service/    # File uploads & media processing
├── user-service/     # User profiles & relationships
├── notification-service/ # Push notifications & alerts
└── shared/          # Shared libraries & utilities
```

## Services

### Auth Service (Port 3001)
- User registration/login
- JWT token management
- Password reset
- Phone/email verification

### Chat Service (Port 3002)
- Real-time messaging via WebSocket
- Group chat management
- Message history
- Typing indicators & presence

### Feed Service (Port 3003)
- Post creation & management
- Timeline generation
- Recommendations & ranking
- Likes, comments, shares

### Media Service (Port 3004)
- File upload handling
- Image/video processing
- CDN integration
- Media metadata

### User Service (Port 3005)
- User profiles
- Follow/contact relationships
- User search
- Account settings

### Notification Service (Port 3006)
- Push notification delivery
- In-app notifications
- Email notifications
- Notification preferences

## Shared Libraries

- **Database**: TypeORM entities & migrations
- **Utils**: Common utilities & helpers
- **DTOs**: Data Transfer Objects
- **Guards**: Authentication & authorization
- **Interceptors**: Logging, validation, transformation

## Development Setup

1. Install dependencies: `npm install`
2. Set up environment variables
3. Start PostgreSQL and Redis
4. Run database migrations
5. Start services in development mode

## API Gateway

The gateway service routes requests to appropriate microservices and handles:
- Request routing & load balancing
- Rate limiting
- CORS configuration
- Request/response logging
- Authentication middleware