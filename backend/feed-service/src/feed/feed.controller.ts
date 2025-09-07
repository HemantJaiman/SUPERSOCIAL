import {
  Controller,
  Get,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { FeedService } from './feed.service';

@Controller('feed')
@UseGuards(AuthGuard('jwt'))
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Get()
  async getHomeFeed(
    @Request() req,
    @Query('type') type: 'home' | 'explore' | 'following' = 'home',
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
  ) {
    return this.feedService.getHomeFeed(req.user.id, {
      type,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  }

  @Get('stories')
  async getStoriesFeed(@Request() req) {
    return this.feedService.getStoriesFeed(req.user.id);
  }

  @Get('trending/hashtags')
  async getTrendingHashtags(@Query('limit') limit: string = '10') {
    return this.feedService.getTrendingHashtags(parseInt(limit));
  }
}