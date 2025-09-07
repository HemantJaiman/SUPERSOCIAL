import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { Chat, ChatMember, User, ChatType, ChatMemberRole } from '../../shared/entities';
import { CreateChatDto, UpdateChatDto, AddMemberDto } from './dto/chat.dto';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Chat)
    private readonly chatRepository: Repository<Chat>,
    @InjectRepository(ChatMember)
    private readonly chatMemberRepository: Repository<ChatMember>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async createChat(userId: string, createChatDto: CreateChatDto): Promise<Chat> {
    const { type, title, avatar_url, member_ids } = createChatDto;

    // Validate member IDs
    const members = await this.userRepository.findBy({
      id: In([userId, ...member_ids]),
    });

    if (members.length !== member_ids.length + 1) {
      throw new BadRequestException('Some user IDs are invalid');
    }

    // For direct chats, ensure only 2 members
    if (type === ChatType.DIRECT && member_ids.length !== 1) {
      throw new BadRequestException('Direct chat must have exactly 2 members');
    }

    // Check if direct chat already exists
    if (type === ChatType.DIRECT) {
      const existingChat = await this.findDirectChat(userId, member_ids[0]);
      if (existingChat) {
        return existingChat;
      }
    }

    // Create chat
    const chat = this.chatRepository.create({
      id: uuidv4(),
      type,
      title: type === ChatType.DIRECT ? null : title,
      avatar_url,
      created_by: userId,
    });

    const savedChat = await this.chatRepository.save(chat);

    // Add members
    const chatMembers = [userId, ...member_ids].map(memberId => 
      this.chatMemberRepository.create({
        id: uuidv4(),
        chat_id: savedChat.id,
        user_id: memberId,
        role: memberId === userId ? ChatMemberRole.ADMIN : ChatMemberRole.MEMBER,
      })
    );

    await this.chatMemberRepository.save(chatMembers);

    return this.getChatWithMembers(savedChat.id);
  }

  async findDirectChat(user1Id: string, user2Id: string): Promise<Chat | null> {
    const chat = await this.chatRepository
      .createQueryBuilder('chat')
      .innerJoin('chat.members', 'member1', 'member1.user_id = :user1Id', { user1Id })
      .innerJoin('chat.members', 'member2', 'member2.user_id = :user2Id', { user2Id })
      .where('chat.type = :type', { type: ChatType.DIRECT })
      .getOne();

    return chat;
  }

  async getUserChats(userId: string): Promise<Chat[]> {
    return this.chatRepository
      .createQueryBuilder('chat')
      .innerJoin('chat.members', 'member', 'member.user_id = :userId', { userId })
      .leftJoinAndSelect('chat.members', 'allMembers')
      .leftJoinAndSelect('allMembers.user', 'user')
      .orderBy('chat.last_message_at', 'DESC')
      .getMany();
  }

  async getChatById(chatId: string, userId: string): Promise<Chat> {
    const chat = await this.getChatWithMembers(chatId);
    
    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    // Check if user is a member
    const isMember = chat.members.some(member => member.user_id === userId);
    if (!isMember) {
      throw new ForbiddenException('You are not a member of this chat');
    }

    return chat;
  }

  async updateChat(chatId: string, userId: string, updateChatDto: UpdateChatDto): Promise<Chat> {
    const chat = await this.getChatById(chatId, userId);

    // Check if user has permission to update
    const userMember = chat.members.find(member => member.user_id === userId);
    if (!userMember || userMember.role === ChatMemberRole.MEMBER) {
      throw new ForbiddenException('Insufficient permissions');
    }

    await this.chatRepository.update(chatId, updateChatDto);
    return this.getChatWithMembers(chatId);
  }

  async addMember(chatId: string, userId: string, addMemberDto: AddMemberDto): Promise<void> {
    const chat = await this.getChatById(chatId, userId);

    if (chat.type === ChatType.DIRECT) {
      throw new BadRequestException('Cannot add members to direct chat');
    }

    // Check permissions
    const userMember = chat.members.find(member => member.user_id === userId);
    if (!userMember || userMember.role === ChatMemberRole.MEMBER) {
      throw new ForbiddenException('Insufficient permissions');
    }

    // Check if user is already a member
    const existingMember = chat.members.find(member => member.user_id === addMemberDto.user_id);
    if (existingMember) {
      throw new BadRequestException('User is already a member');
    }

    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: addMemberDto.user_id } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Add member
    const newMember = this.chatMemberRepository.create({
      id: uuidv4(),
      chat_id: chatId,
      user_id: addMemberDto.user_id,
      role: addMemberDto.role || ChatMemberRole.MEMBER,
    });

    await this.chatMemberRepository.save(newMember);
  }

  async removeMember(chatId: string, userId: string, memberIdToRemove: string): Promise<void> {
    const chat = await this.getChatById(chatId, userId);

    if (chat.type === ChatType.DIRECT) {
      throw new BadRequestException('Cannot remove members from direct chat');
    }

    // Users can remove themselves
    if (userId !== memberIdToRemove) {
      // Check permissions for removing others
      const userMember = chat.members.find(member => member.user_id === userId);
      if (!userMember || userMember.role === ChatMemberRole.MEMBER) {
        throw new ForbiddenException('Insufficient permissions');
      }
    }

    const memberToRemove = chat.members.find(member => member.user_id === memberIdToRemove);
    if (!memberToRemove) {
      throw new BadRequestException('Member not found');
    }

    await this.chatMemberRepository.delete({ chat_id: chatId, user_id: memberIdToRemove });
  }

  private async getChatWithMembers(chatId: string): Promise<Chat> {
    return this.chatRepository
      .createQueryBuilder('chat')
      .leftJoinAndSelect('chat.members', 'members')
      .leftJoinAndSelect('members.user', 'user')
      .where('chat.id = :chatId', { chatId })
      .getOne();
  }
}