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
import { ThrottlerGuard } from '@nestjs/throttler';

import { PostService } from './post.service';
import { CreatePostDto, UpdatePostDto } from './dto/post.dto';

@Controller('posts')
@UseGuards(ThrottlerGuard)
export class PostController {
  constructor(private readonly postService: PostService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  async createPost(@Request() req, @Body() createPostDto: CreatePostDto) {
    return this.postService.createPost(req.user.id, createPostDto);
  }

  @Get('search')
  async searchPosts(
    @Query('q') query: string,
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
    @Request() req,
  ) {
    const userId = req.user?.id;
    return this.postService.searchPosts(
      query,
      userId,
      parseInt(limit),
      parseInt(offset),
    );
  }

  @Get('user/:userId')
  async getUserPosts(
    @Param('userId') userId: string,
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
    @Request() req,
  ) {
    const requestingUserId = req.user?.id;
    return this.postService.getUserPosts(
      userId,
      requestingUserId,
      parseInt(limit),
      parseInt(offset),
    );
  }

  @Get(':id')
  async getPost(@Param('id') postId: string, @Request() req) {
    const userId = req.user?.id;
    return this.postService.getPost(postId, userId);
  }

  @Put(':id')
  @UseGuards(AuthGuard('jwt'))
  async updatePost(
    @Param('id') postId: string,
    @Request() req,
    @Body() updatePostDto: UpdatePostDto,
  ) {
    return this.postService.updatePost(postId, req.user.id, updatePostDto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  async deletePost(@Param('id') postId: string, @Request() req) {
    await this.postService.deletePost(postId, req.user.id);
    return { message: 'Post deleted successfully' };
  }

  @Post(':id/like')
  @UseGuards(AuthGuard('jwt'))
  async likePost(@Param('id') postId: string, @Request() req) {
    return this.postService.likePost(postId, req.user.id);
  }

  @Get(':id/likes')
  async getPostLikes(
    @Param('id') postId: string,
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
  ) {
    return this.postService.getPostLikes(
      postId,
      parseInt(limit),
      parseInt(offset),
    );
  }
}