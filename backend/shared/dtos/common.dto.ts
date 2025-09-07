import { Transform } from 'class-transformer';
import { IsString, IsOptional } from 'class-validator';

export function Trim() {
  return Transform(({ value }) => {
    return typeof value === 'string' ? value.trim() : value;
  });
}

export function Lowercase() {
  return Transform(({ value }) => {
    return typeof value === 'string' ? value.toLowerCase() : value;
  });
}

export class PaginationDto {
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  limit?: number = 20;

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  offset?: number = 0;
}

export class SearchDto extends PaginationDto {
  @IsString()
  @Trim()
  q: string;
}