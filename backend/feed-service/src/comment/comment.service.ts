import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { Comment } from '../entities/comment.entity';
import { Post } from '../../shared/entities';
import { CreateCommentDto, UpdateCommentDto } from './dto/comment.dto';

@Injectable()
export class CommentService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
  ) {}

  async createComment(
    postId: string,
    userId: string,
    createCommentDto: CreateCommentDto,
  ): Promise<Comment> {
    // Verify post exists
    const post = await this.postRepository.findOne({ where: { id: postId } });
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    // Verify parent comment exists if provided
    if (createCommentDto.parent_comment_id) {
      const parentComment = await this.commentRepository.findOne({
        where: { id: createCommentDto.parent_comment_id, post_id: postId },
      });
      if (!parentComment) {
        throw new NotFoundException('Parent comment not found');
      }
    }

    const comment = this.commentRepository.create({
      id: uuidv4(),
      post_id: postId,
      user_id: userId,
      content: createCommentDto.content,
      parent_comment_id: createCommentDto.parent_comment_id,
      metrics: {
        likes: 0,
        replies: 0,
      },
    });

    const savedComment = await this.commentRepository.save(comment);

    // Increment comment count on post
    await this.incrementPostCommentCount(postId);

    // If this is a reply, increment reply count on parent comment
    if (createCommentDto.parent_comment_id) {
      await this.incrementCommentReplyCount(createCommentDto.parent_comment_id);
    }

    return this.getCommentWithRelations(savedComment.id);
  }

  async getPostComments(
    postId: string,
    limit: number = 20,
    offset: number = 0,
  ): Promise<Comment[]> {
    return this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .where('comment.post_id = :postId', { postId })
      .andWhere('comment.is_deleted = false')
      .andWhere('comment.parent_comment_id IS NULL') // Only top-level comments
      .orderBy('comment.created_at', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();
  }

  async getCommentReplies(
    commentId: string,
    limit: number = 10,
    offset: number = 0,
  ): Promise<Comment[]> {
    return this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .where('comment.parent_comment_id = :commentId', { commentId })
      .andWhere('comment.is_deleted = false')
      .orderBy('comment.created_at', 'ASC')
      .skip(offset)
      .take(limit)
      .getMany();
  }

  async updateComment(
    commentId: string,
    userId: string,
    updateCommentDto: UpdateCommentDto,
  ): Promise<Comment> {
    const comment = await this.commentRepository.findOne({
      where: { id: commentId },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.user_id !== userId) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    await this.commentRepository.update(commentId, {
      content: updateCommentDto.content,
      is_edited: true,
    });

    return this.getCommentWithRelations(commentId);
  }

  async deleteComment(commentId: string, userId: string): Promise<void> {
    const comment = await this.commentRepository.findOne({
      where: { id: commentId },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.user_id !== userId) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    await this.commentRepository.update(commentId, {
      is_deleted: true,
      content: '[Comment deleted]',
    });

    // Decrement comment count on post
    await this.decrementPostCommentCount(comment.post_id);

    // If this was a reply, decrement reply count on parent comment
    if (comment.parent_comment_id) {
      await this.decrementCommentReplyCount(comment.parent_comment_id);
    }
  }

  private async getCommentWithRelations(commentId: string): Promise<Comment> {
    return this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .leftJoinAndSelect('comment.parent_comment', 'parent_comment')
      .where('comment.id = :commentId', { commentId })
      .getOne();
  }

  private async incrementPostCommentCount(postId: string): Promise<void> {
    await this.postRepository
      .createQueryBuilder()
      .update(Post)
      .set({
        metrics: () => `jsonb_set(metrics, '{comments}', (COALESCE(metrics->>'comments', '0')::int + 1)::text::jsonb)`,
      })
      .where('id = :postId', { postId })
      .execute();
  }

  private async decrementPostCommentCount(postId: string): Promise<void> {
    await this.postRepository
      .createQueryBuilder()
      .update(Post)
      .set({
        metrics: () => `jsonb_set(metrics, '{comments}', GREATEST((COALESCE(metrics->>'comments', '0')::int - 1), 0)::text::jsonb)`,
      })
      .where('id = :postId', { postId })
      .execute();
  }

  private async incrementCommentReplyCount(commentId: string): Promise<void> {
    await this.commentRepository
      .createQueryBuilder()
      .update(Comment)
      .set({
        metrics: () => `jsonb_set(metrics, '{replies}', (COALESCE(metrics->>'replies', '0')::int + 1)::text::jsonb)`,
      })
      .where('id = :commentId', { commentId })
      .execute();
  }

  private async decrementCommentReplyCount(commentId: string): Promise<void> {
    await this.commentRepository
      .createQueryBuilder()
      .update(Comment)
      .set({
        metrics: () => `jsonb_set(metrics, '{replies}', GREATEST((COALESCE(metrics->>'replies', '0')::int - 1), 0)::text::jsonb)`,
      })
      .where('id = :commentId', { commentId })
      .execute();
  }
}