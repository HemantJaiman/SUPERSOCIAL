import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService {
  private readonly redis: Redis;

  constructor(private configService: ConfigService) {
    this.redis = new Redis(configService.get('REDIS_URL', 'redis://localhost:6379'));
  }

  async setUserStatus(userId: string, status: 'online' | 'offline'): Promise<void> {
    const key = `user:${userId}:status`;
    if (status === 'online') {
      await this.redis.set(key, 'online', 'EX', 300); // 5 minutes TTL
    } else {
      await this.redis.del(key);
    }
  }

  async getUserStatus(userId: string): Promise<'online' | 'offline'> {
    const status = await this.redis.get(`user:${userId}:status`);
    return status === 'online' ? 'online' : 'offline';
  }

  async setTypingStatus(chatId: string, userId: string, isTyping: boolean): Promise<void> {
    const key = `chat:${chatId}:typing`;
    if (isTyping) {
      await this.redis.sadd(key, userId);
      await this.redis.expire(key, 10); // 10 seconds TTL
    } else {
      await this.redis.srem(key, userId);
    }
  }

  async getTypingUsers(chatId: string): Promise<string[]> {
    return this.redis.smembers(`chat:${chatId}:typing`);
  }

  async addUserToRoom(userId: string, chatId: string): Promise<void> {
    await this.redis.sadd(`chat:${chatId}:users`, userId);
  }

  async removeUserFromRoom(userId: string, chatId: string): Promise<void> {
    await this.redis.srem(`chat:${chatId}:users`, userId);
  }

  async getRoomUsers(chatId: string): Promise<string[]> {
    return this.redis.smembers(`chat:${chatId}:users`);
  }

  async cacheMessage(messageId: string, message: any): Promise<void> {
    await this.redis.setex(`message:${messageId}`, 3600, JSON.stringify(message)); // 1 hour cache
  }

  async getCachedMessage(messageId: string): Promise<any | null> {
    const cached = await this.redis.get(`message:${messageId}`);
    return cached ? JSON.parse(cached) : null;
  }
}