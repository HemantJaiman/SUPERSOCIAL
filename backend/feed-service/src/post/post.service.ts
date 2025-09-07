import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { Post, User, PostVisibility, PostType } from '../../shared/entities';
import { Like } from '../entities/like.entity';
import { Comment } from '../entities/comment.entity';
import { CreatePostDto, UpdatePostDto } from './dto/post.dto';
import { LikeService } from '../like/like.service';

@Injectable()
export class PostService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Like)
    private readonly likeRepository: Repository<Like>,
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
    private readonly likeService: LikeService,
  ) {}

  async createPost(userId: string, createPostDto: CreatePostDto): Promise<Post> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // For stories, set expiration to 24 hours
    let expiresAt = createPostDto.expires_at;
    if (createPostDto.type === PostType.STORY && !expiresAt) {
      expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);
    }

    const post = this.postRepository.create({
      id: uuidv4(),
      author_id: userId,
      type: createPostDto.type,
      caption: createPostDto.caption,
      media_urls: createPostDto.media_urls || [],
      visibility: createPostDto.visibility || PostVisibility.PUBLIC,
      location: createPostDto.location,
      hashtags: createPostDto.hashtags || [],
      mentions: createPostDto.mentions || [],
      expires_at: expiresAt,
      metrics: {
        likes: 0,
        comments: 0,
        shares: 0,
        views: 0,
      },
    });

    return this.postRepository.save(post);
  }

  async getPost(postId: string, userId?: string): Promise<Post> {
    const post = await this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .where('post.id = :postId', { postId })
      .andWhere('post.is_deleted = false')
      .getOne();

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    // Check if post is expired (for stories)
    if (post.expires_at && post.expires_at < new Date()) {
      throw new NotFoundException('Post has expired');
    }

    // Check visibility permissions
    if (!this.canUserViewPost(post, userId)) {
      throw new NotFoundException('Post not found');
    }

    // Increment view count
    if (userId && userId !== post.author_id) {
      await this.incrementMetric(postId, 'views');
    }

    return post;
  }

  async getUserPosts(
    targetUserId: string,
    requestingUserId?: string,
    limit: number = 20,
    offset: number = 0,
  ): Promise<Post[]> {
    const query = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .where('post.author_id = :targetUserId', { targetUserId })
      .andWhere('post.is_deleted = false')
      .andWhere('post.type != :storyType', { storyType: PostType.STORY });

    // Apply visibility filters
    if (requestingUserId !== targetUserId) {
      query.andWhere('post.visibility = :visibility', { 
        visibility: PostVisibility.PUBLIC 
      });
    }

    return query
      .orderBy('post.created_at', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();
  }

  async updatePost(
    postId: string,
    userId: string,
    updatePostDto: UpdatePostDto,
  ): Promise<Post> {
    const post = await this.getPost(postId, userId);

    if (post.author_id !== userId) {
      throw new ForbiddenException('You can only update your own posts');
    }

    await this.postRepository.update(postId, updatePostDto);
    return this.getPost(postId, userId);
  }

  async deletePost(postId: string, userId: string): Promise<void> {
    const post = await this.getPost(postId, userId);

    if (post.author_id !== userId) {
      throw new ForbiddenException('You can only delete your own posts');
    }

    await this.postRepository.update(postId, { is_deleted: true });
  }

  async likePost(postId: string, userId: string): Promise<{ liked: boolean; likeCount: number }> {
    const post = await this.getPost(postId, userId);
    const existingLike = await this.likeRepository.findOne({
      where: { post_id: postId, user_id: userId },
    });

    if (existingLike) {
      // Unlike
      await this.likeRepository.delete(existingLike.id);
      await this.decrementMetric(postId, 'likes');
      
      const likeCount = await this.likeRepository.count({ where: { post_id: postId } });
      return { liked: false, likeCount };
    } else {
      // Like
      const like = this.likeRepository.create({
        id: uuidv4(),
        post_id: postId,
        user_id: userId,
      });
      
      await this.likeRepository.save(like);
      await this.incrementMetric(postId, 'likes');
      
      const likeCount = await this.likeRepository.count({ where: { post_id: postId } });
      return { liked: true, likeCount };
    }
  }

  async getPostLikes(postId: string, limit: number = 20, offset: number = 0): Promise<Like[]> {
    return this.likeRepository.find({
      where: { post_id: postId },
      relations: ['user'],
      order: { created_at: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async searchPosts(
    query: string,
    userId?: string,
    limit: number = 20,
    offset: number = 0,
  ): Promise<Post[]> {
    const queryBuilder = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .where('post.is_deleted = false')
      .andWhere('post.visibility = :visibility', { visibility: PostVisibility.PUBLIC })
      .andWhere(
        '(post.caption ILIKE :query OR :hashtag = ANY(post.hashtags))',
        { 
          query: `%${query}%`,
          hashtag: query.startsWith('#') ? query : `#${query}`
        }
      );

    return queryBuilder
      .orderBy('post.created_at', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();
  }

  private canUserViewPost(post: Post, userId?: string): boolean {
    if (post.visibility === PostVisibility.PUBLIC) {
      return true;
    }

    if (!userId) {
      return false;
    }

    if (post.author_id === userId) {
      return true;
    }

    // For followers-only posts, we'd need to check the follow relationship
    // For now, we'll allow it if the user is authenticated
    return post.visibility === PostVisibility.FOLLOWERS;
  }

  private async incrementMetric(postId: string, metric: string): Promise<void> {
    await this.postRepository
      .createQueryBuilder()
      .update(Post)
      .set({
        metrics: () => `jsonb_set(metrics, '{${metric}}', (COALESCE(metrics->>'${metric}', '0')::int + 1)::text::jsonb)`,
      })
      .where('id = :postId', { postId })
      .execute();
  }

  private async decrementMetric(postId: string, metric: string): Promise<void> {
    await this.postRepository
      .createQueryBuilder()
      .update(Post)
      .set({
        metrics: () => `jsonb_set(metrics, '{${metric}}', GREATEST((COALESCE(metrics->>'${metric}', '0')::int - 1), 0)::text::jsonb)`,
      })
      .where('id = :postId', { postId })
      .execute();
  }
}