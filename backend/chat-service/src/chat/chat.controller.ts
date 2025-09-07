import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { ChatService } from './chat.service';
import { CreateChatDto, UpdateChatDto, AddMemberDto } from './dto/chat.dto';

@Controller('chats')
@UseGuards(AuthGuard('jwt'))
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async createChat(@Request() req, @Body() createChatDto: CreateChatDto) {
    return this.chatService.createChat(req.user.id, createChatDto);
  }

  @Get()
  async getUserChats(@Request() req) {
    return this.chatService.getUserChats(req.user.id);
  }

  @Get(':id')
  async getChatById(@Param('id') chatId: string, @Request() req) {
    return this.chatService.getChatById(chatId, req.user.id);
  }

  @Put(':id')
  async updateChat(
    @Param('id') chatId: string,
    @Request() req,
    @Body() updateChatDto: UpdateChatDto,
  ) {
    return this.chatService.updateChat(chatId, req.user.id, updateChatDto);
  }

  @Post(':id/members')
  async addMember(
    @Param('id') chatId: string,
    @Request() req,
    @Body() addMemberDto: AddMemberDto,
  ) {
    await this.chatService.addMember(chatId, req.user.id, addMemberDto);
    return { message: 'Member added successfully' };
  }

  @Delete(':id/members/:memberId')
  async removeMember(
    @Param('id') chatId: string,
    @Param('memberId') memberIdToRemove: string,
    @Request() req,
  ) {
    await this.chatService.removeMember(chatId, req.user.id, memberIdToRemove);
    return { message: 'Member removed successfully' };
  }
}