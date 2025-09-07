import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Post, Follow, PostVisibility, PostType } from '../../shared/entities';

export interface FeedOptions {
  limit?: number;
  offset?: number;
  type?: 'home' | 'explore' | 'following';
}

@Injectable()
export class FeedService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(Follow)
    private readonly followRepository: Repository<Follow>,
  ) {}

  async getHomeFeed(userId: string, options: FeedOptions = {}): Promise<Post[]> {
    const { limit = 20, offset = 0, type = 'home' } = options;

    if (type === 'following') {
      return this.getFollowingFeed(userId, limit, offset);
    }

    if (type === 'explore') {
      return this.getExploreFeed(userId, limit, offset);
    }

    // Default home feed - mix of following and popular content
    const followingPosts = await this.getFollowingFeed(userId, Math.floor(limit * 0.7), offset);
    const explorePosts = await this.getExploreFeed(userId, Math.ceil(limit * 0.3), 0);

    // Merge and sort by creation date
    const allPosts = [...followingPosts, ...explorePosts];
    return allPosts
      .sort((a, b) => b.created_at.getTime() - a.created_at.getTime())
      .slice(0, limit);
  }

  async getFollowingFeed(userId: string, limit: number = 20, offset: number = 0): Promise<Post[]> {
    // Get users that the current user follows
    const followedUsers = await this.followRepository
      .createQueryBuilder('follow')
      .select('follow.followee_id')
      .where('follow.follower_id = :userId', { userId })
      .getMany();

    if (followedUsers.length === 0) {
      return [];
    }

    const followedUserIds = followedUsers.map(f => f.followee_id);

    return this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .where('post.author_id IN (:...followedUserIds)', { followedUserIds })
      .andWhere('post.is_deleted = false')
      .andWhere('post.visibility IN (:...visibilities)', { 
        visibilities: [PostVisibility.PUBLIC, PostVisibility.FOLLOWERS] 
      })
      .andWhere('post.type != :storyType', { storyType: PostType.STORY })
      .andWhere('(post.expires_at IS NULL OR post.expires_at > NOW())')
      .orderBy('post.created_at', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();
  }

  async getExploreFeed(userId: string, limit: number = 20, offset: number = 0): Promise<Post[]> {
    // Get trending/popular posts from users not followed
    const followedUsers = await this.followRepository
      .createQueryBuilder('follow')
      .select('follow.followee_id')
      .where('follow.follower_id = :userId', { userId })
      .getMany();

    const followedUserIds = followedUsers.map(f => f.followee_id);
    followedUserIds.push(userId); // Exclude own posts

    const queryBuilder = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .where('post.is_deleted = false')
      .andWhere('post.visibility = :visibility', { visibility: PostVisibility.PUBLIC })
      .andWhere('post.type != :storyType', { storyType: PostType.STORY })
      .andWhere('(post.expires_at IS NULL OR post.expires_at > NOW())');

    if (followedUserIds.length > 0) {
      queryBuilder.andWhere('post.author_id NOT IN (:...followedUserIds)', { followedUserIds });
    }

    return queryBuilder
      .orderBy("((post.metrics->>'likes')::int + (post.metrics->>'comments')::int + (post.metrics->>'views')::int)", 'DESC')
      .addOrderBy('post.created_at', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();
  }

  async getStoriesFeed(userId: string): Promise<Post[]> {
    // Get stories from followed users
    const followedUsers = await this.followRepository
      .createQueryBuilder('follow')
      .select('follow.followee_id')
      .where('follow.follower_id = :userId', { userId })
      .getMany();

    const followedUserIds = followedUsers.map(f => f.followee_id);

    if (followedUserIds.length === 0) {
      return [];
    }

    return this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .where('post.author_id IN (:...followedUserIds)', { followedUserIds })
      .andWhere('post.is_deleted = false')
      .andWhere('post.type = :storyType', { storyType: PostType.STORY })
      .andWhere('post.expires_at > NOW()')
      .orderBy('post.created_at', 'DESC')
      .getMany();
  }

  async getTrendingHashtags(limit: number = 10): Promise<{ hashtag: string; count: number }[]> {
    const result = await this.postRepository
      .createQueryBuilder('post')
      .select('hashtag, COUNT(*) as count')
      .from(
        (subQuery) => {
          return subQuery
            .select('unnest(hashtags) as hashtag')
            .from(Post, 'post')
            .where('post.created_at > NOW() - INTERVAL \'7 days\'')
            .andWhere('post.is_deleted = false')
            .andWhere('post.visibility = :visibility', { visibility: PostVisibility.PUBLIC });
        },
        'hashtag_counts'
      )
      .groupBy('hashtag')
      .orderBy('count', 'DESC')
      .limit(limit)
      .getRawMany();

    return result.map(row => ({
      hashtag: row.hashtag,
      count: parseInt(row.count),
    }));
  }
}