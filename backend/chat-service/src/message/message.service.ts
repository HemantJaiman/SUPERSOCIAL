import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { Message, Chat, ChatMember, MessageStatus } from '../../shared/entities';
import { CreateMessageDto, UpdateMessageDto, MessageReactionDto } from './dto/message.dto';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,
    @InjectRepository(Chat)
    private readonly chatRepository: Repository<Chat>,
    @InjectRepository(ChatMember)
    private readonly chatMemberRepository: Repository<ChatMember>,
    private readonly redisService: RedisService,
  ) {}

  async createMessage(userId: string, createMessageDto: CreateMessageDto): Promise<Message> {
    const { chat_id, content, content_type, media_metadata, reply_to } = createMessageDto;

    // Verify user is a member of the chat
    const membership = await this.chatMemberRepository.findOne({
      where: { chat_id, user_id: userId },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this chat');
    }

    // Validate reply_to message if provided
    if (reply_to) {
      const replyMessage = await this.messageRepository.findOne({
        where: { id: reply_to, chat_id },
      });
      if (!replyMessage) {
        throw new NotFoundException('Reply message not found');
      }
    }

    // Create message
    const message = this.messageRepository.create({
      id: uuidv4(),
      chat_id,
      sender_id: userId,
      content,
      content_type: content_type || 'text',
      media_metadata,
      reply_to,
      status: MessageStatus.SENT,
    });

    const savedMessage = await this.messageRepository.save(message);

    // Update chat's last_message_at
    await this.chatRepository.update(chat_id, {
      last_message_at: new Date(),
    });

    // Cache the message
    await this.redisService.cacheMessage(savedMessage.id, savedMessage);

    // Get full message with relations
    return this.getMessageWithRelations(savedMessage.id);
  }

  async getChatMessages(
    chatId: string,
    userId: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<{ messages: Message[]; total: number }> {
    // Verify user is a member of the chat
    const membership = await this.chatMemberRepository.findOne({
      where: { chat_id: chatId, user_id: userId },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this chat');
    }

    const [messages, total] = await this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .leftJoinAndSelect('message.replied_message', 'replied_message')
      .where('message.chat_id = :chatId', { chatId })
      .andWhere('message.is_deleted = false')
      .orderBy('message.created_at', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    return { messages: messages.reverse(), total };
  }

  async updateMessage(
    messageId: string,
    userId: string,
    updateMessageDto: UpdateMessageDto,
  ): Promise<Message> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['sender'],
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (message.sender_id !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }

    await this.messageRepository.update(messageId, {
      content: updateMessageDto.content,
      is_edited: true,
    });

    return this.getMessageWithRelations(messageId);
  }

  async deleteMessage(messageId: string, userId: string): Promise<void> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['sender'],
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (message.sender_id !== userId) {
      throw new ForbiddenException('You can only delete your own messages');
    }

    await this.messageRepository.update(messageId, {
      is_deleted: true,
      content: '[Message deleted]',
    });
  }

  async addReaction(
    messageId: string,
    userId: string,
    reactionDto: MessageReactionDto,
  ): Promise<Message> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Verify user is a member of the chat
    const membership = await this.chatMemberRepository.findOne({
      where: { chat_id: message.chat_id, user_id: userId },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this chat');
    }

    const reactions = message.reactions || {};
    const emoji = reactionDto.emoji;

    if (!reactions[emoji]) {
      reactions[emoji] = [];
    }

    // Toggle reaction
    const userIndex = reactions[emoji].indexOf(userId);
    if (userIndex > -1) {
      reactions[emoji].splice(userIndex, 1);
      if (reactions[emoji].length === 0) {
        delete reactions[emoji];
      }
    } else {
      reactions[emoji].push(userId);
    }

    await this.messageRepository.update(messageId, { reactions });

    return this.getMessageWithRelations(messageId);
  }

  async markAsRead(chatId: string, userId: string, messageId: string): Promise<void> {
    // Verify user is a member of the chat
    const membership = await this.chatMemberRepository.findOne({
      where: { chat_id: chatId, user_id: userId },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this chat');
    }

    // Mark message as read (this is a simplified implementation)
    // In a real app, you'd have a separate read_receipts table
    await this.messageRepository.update(
      { chat_id: chatId, id: messageId },
      { status: MessageStatus.READ },
    );
  }

  private async getMessageWithRelations(messageId: string): Promise<Message> {
    return this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .leftJoinAndSelect('message.replied_message', 'replied_message')
      .leftJoinAndSelect('replied_message.sender', 'replied_sender')
      .where('message.id = :messageId', { messageId })
      .getOne();
  }
}