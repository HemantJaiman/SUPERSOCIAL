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

import { CommentService } from './comment.service';
import { CreateCommentDto, UpdateCommentDto } from './dto/comment.dto';

@Controller('comments')
@UseGuards(AuthGuard('jwt'))
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Post('post/:postId')
  async createComment(
    @Param('postId') postId: string,
    @Request() req,
    @Body() createCommentDto: CreateCommentDto,
  ) {
    return this.commentService.createComment(postId, req.user.id, createCommentDto);
  }

  @Get('post/:postId')
  async getPostComments(
    @Param('postId') postId: string,
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
  ) {
    return this.commentService.getPostComments(
      postId,
      parseInt(limit),
      parseInt(offset),
    );
  }

  @Get(':commentId/replies')
  async getCommentReplies(
    @Param('commentId') commentId: string,
    @Query('limit') limit: string = '10',
    @Query('offset') offset: string = '0',
  ) {
    return this.commentService.getCommentReplies(
      commentId,
      parseInt(limit),
      parseInt(offset),
    );
  }

  @Put(':id')
  async updateComment(
    @Param('id') commentId: string,
    @Request() req,
    @Body() updateCommentDto: UpdateCommentDto,
  ) {
    return this.commentService.updateComment(commentId, req.user.id, updateCommentDto);
  }

  @Delete(':id')
  async deleteComment(@Param('id') commentId: string, @Request() req) {
    await this.commentService.deleteComment(commentId, req.user.id);
    return { message: 'Comment deleted successfully' };
  }
}