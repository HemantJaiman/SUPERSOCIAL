import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';

import { ChatController } from './chat/chat.controller';
import { ChatService } from './chat/chat.service';
import { MessageController } from './message/message.controller';
import { MessageService } from './message/message.service';
import { ChatGateway } from './websocket/chat.gateway';
import { RedisService } from './redis/redis.service';

// Import shared entities
import { User, Chat, ChatMember, Message } from '../../shared/entities';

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
        entities: [User, Chat, ChatMember, Message],
        synchronize: process.env.NODE_ENV === 'development',
        logging: process.env.NODE_ENV === 'development',
      }),
    }),
    TypeOrmModule.forFeature([User, Chat, ChatMember, Message]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: '1d' },
      }),
    }),
  ],
  controllers: [ChatController, MessageController],
  providers: [ChatService, MessageService, ChatGateway, RedisService],
})
export class AppModule {}