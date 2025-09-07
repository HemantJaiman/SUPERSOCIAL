export interface User {
  id: string;
  username: string;
  display_name: string;
  email: string;
  profile_photo_url?: string;
  bio?: string;
  account_type: 'personal' | 'business' | 'creator';
  verified: boolean;
  created_at: string;
}

export interface Post {
  id: string;
  author_id: string;
  author: User;
  type: 'photo' | 'video' | 'text' | 'story' | 'reel' | 'carousel';
  caption?: string;
  media_urls: string[];
  visibility: 'public' | 'followers' | 'private';
  location?: any;
  hashtags: string[];
  mentions: string[];
  metrics: {
    likes: number;
    comments: number;
    shares: number;
    views: number;
  };
  created_at: string;
  updated_at: string;
}

export interface Chat {
  id: string;
  type: 'direct' | 'group' | 'channel';
  title?: string;
  avatar_url?: string;
  members: ChatMember[];
  last_message_at?: string;
  created_at: string;
}

export interface ChatMember {
  id: string;
  user_id: string;
  user: User;
  role: 'admin' | 'moderator' | 'member';
  joined_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  sender: User;
  content: string;
  content_type: 'text' | 'image' | 'video' | 'file' | 'voice';
  status: 'sent' | 'delivered' | 'read';
  reply_to?: string;
  replied_message?: Message;
  is_edited: boolean;
  reactions?: Record<string, string[]>;
  created_at: string;
}

export interface ApiResponse<T> {
  data?: T;
  message?: string;
  error?: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}