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

@Entity('contacts')
@Index(['owner_user_id', 'contact_user_id'], { unique: true })
export class Contact {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  owner_user_id: string;

  @Column()
  contact_user_id: string;

  @Column({ nullable: true, length: 100 })
  alias: string;

  @Column({ default: false })
  is_blocked: boolean;

  @Column({ default: false })
  is_favorite: boolean;

  @CreateDateColumn()
  created_at: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.contacts)
  @JoinColumn({ name: 'owner_user_id' })
  owner: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'contact_user_id' })
  contact: User;
}