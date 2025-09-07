import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';

export enum PostType {
  PHOTO = 'photo',
  VIDEO = 'video',
  TEXT = 'text',
  STORY = 'story',
  REEL = 'reel',
  CAROUSEL = 'carousel',
}

export enum PostVisibility {
  PUBLIC = 'public',
  FOLLOWERS = 'followers',
  PRIVATE = 'private',
}

@Entity('posts')
@Index(['author_id', 'created_at'])
@Index(['visibility', 'created_at'])
export class Post {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  author_id: string;

  @Column({
    type: 'enum',
    enum: PostType,
    default: PostType.PHOTO,
  })
  type: PostType;

  @Column({ type: 'text', nullable: true })
  caption: string;

  @Column('text', { array: true, default: [] })
  media_urls: string[];

  @Column({
    type: 'enum',
    enum: PostVisibility,
    default: PostVisibility.PUBLIC,
  })
  visibility: PostVisibility;

  @Column({ type: 'jsonb', nullable: true })
  location: any;

  @Column({ type: 'text', array: true, default: [] })
  hashtags: string[];

  @Column({ type: 'text', array: true, default: [] })
  mentions: string[];

  @Column({ type: 'jsonb', default: {} })
  metrics: {
    likes?: number;
    comments?: number;
    shares?: number;
    views?: number;
  };

  @Column({ default: false })
  is_deleted: boolean;

  @Column({ nullable: true })
  expires_at: Date; // For stories

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.posts)
  @JoinColumn({ name: 'author_id' })
  author: User;
}