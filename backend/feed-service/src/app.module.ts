import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';

import { PostController } from './post/post.controller';
import { PostService } from './post/post.service';
import { FeedController } from './feed/feed.controller';
import { FeedService } from './feed/feed.service';
import { LikeService } from './like/like.service';
import { CommentService } from './comment/comment.service';
import { CommentController } from './comment/comment.controller';

// Import shared entities
import { User, Post, Follow } from '../../shared/entities';

// Additional entities for feed service
import { Like } from './entities/like.entity';
import { Comment } from './entities/comment.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get('DATABASE_URL'),
        entities: [User, Post, Follow, Like, Comment],
        synchronize: process.env.NODE_ENV === 'development',
        logging: process.env.NODE_ENV === 'development',
      }),
    }),
    TypeOrmModule.forFeature([User, Post, Follow, Like, Comment]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: '1d' },
      }),
    }),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 50, // 50 requests per minute
    }]),
  ],
  controllers: [PostController, FeedController, CommentController],
  providers: [PostService, FeedService, LikeService, CommentService],
})
export class AppModule {}