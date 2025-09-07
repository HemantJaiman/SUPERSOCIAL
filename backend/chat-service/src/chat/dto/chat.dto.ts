import { IsString, IsOptional, IsEnum, IsUUID, IsArray } from 'class-validator';
import { ChatType } from '../../shared/entities';

export class CreateChatDto {
  @IsEnum(ChatType)
  type: ChatType;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  avatar_url?: string;

  @IsArray()
  @IsUUID(4, { each: true })
  member_ids: string[];
}

export class UpdateChatDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  avatar_url?: string;
}

export class AddMemberDto {
  @IsUUID()
  user_id: string;

  @IsOptional()
  @IsEnum(['admin', 'moderator', 'member'])
  role?: string;
}