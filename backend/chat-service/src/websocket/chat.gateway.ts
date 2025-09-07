import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { Logger } from '@nestjs/common';

import { MessageService } from '../message/message.service';
import { ChatService } from '../chat/chat.service';
import { RedisService } from '../redis/redis.service';

interface AuthenticatedSocket extends Socket {
  userId: string;
  user: any;
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3001', 'http://localhost:3000'],
    credentials: true,
  },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly messageService: MessageService,
    private readonly chatService: ChatService,
    private readonly redisService: RedisService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      // Extract token from handshake
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.split(' ')[1];
      
      if (!token) {
        this.logger.warn('Client connected without token');
        client.disconnect();
        return;
      }

      // Verify JWT token
      const payload = this.jwtService.verify(token);
      client.userId = payload.sub;
      client.user = payload;

      // Set user online status
      await this.redisService.setUserStatus(client.userId, 'online');

      // Join user's chat rooms
      const userChats = await this.chatService.getUserChats(client.userId);
      for (const chat of userChats) {
        client.join(`chat:${chat.id}`);
        await this.redisService.addUserToRoom(client.userId, chat.id);
      }

      this.logger.log(`User ${client.userId} connected`);
      
      // Emit user online status to relevant chats
      this.broadcastUserStatus(client.userId, 'online');

    } catch (error) {
      this.logger.error('Connection authentication failed:', error.message);
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      // Set user offline status
      await this.redisService.setUserStatus(client.userId, 'offline');

      // Remove from chat rooms
      const userChats = await this.chatService.getUserChats(client.userId);
      for (const chat of userChats) {
        await this.redisService.removeUserFromRoom(client.userId, chat.id);
      }

      this.logger.log(`User ${client.userId} disconnected`);
      
      // Emit user offline status with delay
      setTimeout(() => {
        this.broadcastUserStatus(client.userId, 'offline');
      }, 5000); // 5 second delay
    }
  }

  @SubscribeMessage('join_chat')
  async handleJoinChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chat_id: string },
  ) {
    try {
      // Verify user is a member of this chat
      const chat = await this.chatService.getChatById(data.chat_id, client.userId);
      
      client.join(`chat:${data.chat_id}`);
      await this.redisService.addUserToRoom(client.userId, data.chat_id);
      
      this.logger.log(`User ${client.userId} joined chat ${data.chat_id}`);
      
      client.emit('joined_chat', { chat_id: data.chat_id });
    } catch (error) {
      client.emit('error', { message: error.message });
    }
  }

  @SubscribeMessage('leave_chat')
  async handleLeaveChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chat_id: string },
  ) {
    client.leave(`chat:${data.chat_id}`);
    await this.redisService.removeUserFromRoom(client.userId, data.chat_id);
    
    this.logger.log(`User ${client.userId} left chat ${data.chat_id}`);
    client.emit('left_chat', { chat_id: data.chat_id });
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: {
      chat_id: string;
      content: string;
      content_type?: string;
      reply_to?: string;
      media_metadata?: any;
    },
  ) {
    try {
      // Create message through service
      const message = await this.messageService.createMessage(client.userId, {
        chat_id: data.chat_id,
        content: data.content,
        content_type: data.content_type as any,
        reply_to: data.reply_to,
        media_metadata: data.media_metadata,
      });

      // Broadcast message to all chat members
      this.server.to(`chat:${data.chat_id}`).emit('new_message', {
        type: 'message.created',
        message,
      });

      this.logger.log(`Message sent in chat ${data.chat_id} by user ${client.userId}`);

    } catch (error) {
      client.emit('error', { message: error.message });
    }
  }

  @SubscribeMessage('typing_start')
  async handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chat_id: string },
  ) {
    await this.redisService.setTypingStatus(data.chat_id, client.userId, true);
    
    // Broadcast typing status to other users in chat
    client.to(`chat:${data.chat_id}`).emit('user_typing', {
      chat_id: data.chat_id,
      user_id: client.userId,
      is_typing: true,
    });
  }

  @SubscribeMessage('typing_stop')
  async handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chat_id: string },
  ) {
    await this.redisService.setTypingStatus(data.chat_id, client.userId, false);
    
    // Broadcast typing status to other users in chat
    client.to(`chat:${data.chat_id}`).emit('user_typing', {
      chat_id: data.chat_id,
      user_id: client.userId,
      is_typing: false,
    });
  }

  @SubscribeMessage('message_read')
  async handleMessageRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chat_id: string; message_id: string },
  ) {
    try {
      await this.messageService.markAsRead(data.chat_id, client.userId, data.message_id);
      
      // Broadcast read receipt
      client.to(`chat:${data.chat_id}`).emit('message_read', {
        chat_id: data.chat_id,
        message_id: data.message_id,
        read_by: client.userId,
        read_at: new Date(),
      });

    } catch (error) {
      client.emit('error', { message: error.message });
    }
  }

  @SubscribeMessage('get_online_users')
  async handleGetOnlineUsers(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chat_id: string },
  ) {
    try {
      const roomUsers = await this.redisService.getRoomUsers(data.chat_id);
      const onlineUsers = [];

      for (const userId of roomUsers) {
        const status = await this.redisService.getUserStatus(userId);
        if (status === 'online') {
          onlineUsers.push(userId);
        }
      }

      client.emit('online_users', {
        chat_id: data.chat_id,
        online_users: onlineUsers,
      });

    } catch (error) {
      client.emit('error', { message: error.message });
    }
  }

  private async broadcastUserStatus(userId: string, status: 'online' | 'offline') {
    // Get all chats where this user is a member
    const userChats = await this.chatService.getUserChats(userId);
    
    for (const chat of userChats) {
      this.server.to(`chat:${chat.id}`).emit('user_status', {
        user_id: userId,
        status,
        timestamp: new Date(),
      });
    }
  }

  // Method to send message from external services
  async sendMessageToChat(chatId: string, message: any) {
    this.server.to(`chat:${chatId}`).emit('new_message', {
      type: 'message.created',
      message,
    });
  }

  // Method to send notification to specific user
  async sendNotificationToUser(userId: string, notification: any) {
    this.server.emit('notification', notification);
  }
}