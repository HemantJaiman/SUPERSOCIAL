import { IsString, IsOptional, IsEnum, IsUUID } from 'class-validator';
import { MessageContentType } from '../../shared/entities';

export class CreateMessageDto {
  @IsUUID()
  chat_id: string;

  @IsString()
  content: string;

  @IsEnum(MessageContentType)
  @IsOptional()
  content_type?: MessageContentType = MessageContentType.TEXT;

  @IsOptional()
  media_metadata?: any;

  @IsOptional()
  @IsUUID()
  reply_to?: string;
}

export class UpdateMessageDto {
  @IsString()
  content: string;
}

export class MessageReactionDto {
  @IsString()
  emoji: string;
}