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

import { MessageService } from './message.service';
import { CreateMessageDto, UpdateMessageDto, MessageReactionDto } from './dto/message.dto';

@Controller('messages')
@UseGuards(AuthGuard('jwt'))
export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  @Post()
  async createMessage(@Request() req, @Body() createMessageDto: CreateMessageDto) {
    return this.messageService.createMessage(req.user.id, createMessageDto);
  }

  @Get('chat/:chatId')
  async getChatMessages(
    @Param('chatId') chatId: string,
    @Request() req,
    @Query('limit') limit: string = '50',
    @Query('offset') offset: string = '0',
  ) {
    return this.messageService.getChatMessages(
      chatId,
      req.user.id,
      parseInt(limit),
      parseInt(offset),
    );
  }

  @Put(':id')
  async updateMessage(
    @Param('id') messageId: string,
    @Request() req,
    @Body() updateMessageDto: UpdateMessageDto,
  ) {
    return this.messageService.updateMessage(messageId, req.user.id, updateMessageDto);
  }

  @Delete(':id')
  async deleteMessage(@Param('id') messageId: string, @Request() req) {
    await this.messageService.deleteMessage(messageId, req.user.id);
    return { message: 'Message deleted successfully' };
  }

  @Post(':id/reactions')
  async addReaction(
    @Param('id') messageId: string,
    @Request() req,
    @Body() reactionDto: MessageReactionDto,
  ) {
    return this.messageService.addReaction(messageId, req.user.id, reactionDto);
  }

  @Post('chat/:chatId/read/:messageId')
  async markAsRead(
    @Param('chatId') chatId: string,
    @Param('messageId') messageId: string,
    @Request() req,
  ) {
    await this.messageService.markAsRead(chatId, req.user.id, messageId);
    return { message: 'Message marked as read' };
  }
}