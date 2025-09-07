import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';

export enum NotificationType {
  MESSAGE = 'message',
  FOLLOW = 'follow',
  LIKE = 'like',
  COMMENT = 'comment',
  MENTION = 'mention',
  CALL = 'call',
  SYSTEM = 'system',
}

@Entity('notifications')
@Index(['user_id', 'created_at'])
@Index(['user_id', 'is_read'])
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  user_id: string;

  @Column({
    type: 'enum',
    enum: NotificationType,
  })
  type: NotificationType;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  payload: any;

  @Column({ default: false })
  is_read: boolean;

  @Column({ nullable: true })
  action_url: string;

  @CreateDateColumn()
  created_at: Date;

  @Column({ nullable: true })
  read_at: Date;

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;
}