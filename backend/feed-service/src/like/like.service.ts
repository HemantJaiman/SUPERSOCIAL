import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Like } from '../entities/like.entity';

@Injectable()
export class LikeService {
  constructor(
    @InjectRepository(Like)
    private readonly likeRepository: Repository<Like>,
  ) {}

  async hasUserLikedPost(userId: string, postId: string): Promise<boolean> {
    const like = await this.likeRepository.findOne({
      where: { user_id: userId, post_id: postId },
    });
    return !!like;
  }

  async getPostLikeCount(postId: string): Promise<number> {
    return this.likeRepository.count({ where: { post_id: postId } });
  }

  async getUserLikedPosts(userId: string, limit: number = 20, offset: number = 0): Promise<Like[]> {
    return this.likeRepository.find({
      where: { user_id: userId },
      relations: ['post', 'post.author'],
      order: { created_at: 'DESC' },
      take: limit,
      skip: offset,
    });
  }
}