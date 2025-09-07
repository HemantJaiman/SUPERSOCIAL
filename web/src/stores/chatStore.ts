import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { Message, Chat } from '@/types';
import Cookies from 'js-cookie';

interface ChatState {
  socket: Socket | null;
  chats: Chat[];
  activeChat: Chat | null;
  messages: Record<string, Message[]>;
  isConnected: boolean;
  typingUsers: Record<string, string[]>;
  onlineUsers: Record<string, string[]>;
  
  // Actions
  connect: () => void;
  disconnect: () => void;
  setActiveChat: (chat: Chat) => void;
  sendMessage: (chatId: string, content: string, replyTo?: string) => void;
  startTyping: (chatId: string) => void;
  stopTyping: (chatId: string) => void;
  addMessage: (message: Message) => void;
  setChats: (chats: Chat[]) => void;
  setMessages: (chatId: string, messages: Message[]) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  socket: null,
  chats: [],
  activeChat: null,
  messages: {},
  isConnected: false,
  typingUsers: {},
  onlineUsers: {},

  connect: () => {
    const token = Cookies.get('access_token');
    if (!token) return;

    const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3002';
    const socket = io(`${WS_URL}/chat`, {
      auth: {
        token,
      },
    });

    socket.on('connect', () => {
      set({ isConnected: true });
      console.log('Connected to chat server');
    });

    socket.on('disconnect', () => {
      set({ isConnected: false });
      console.log('Disconnected from chat server');
    });

    socket.on('new_message', (data: { message: Message }) => {
      get().addMessage(data.message);
    });

    socket.on('user_typing', (data: { chat_id: string; user_id: string; is_typing: boolean }) => {
      const { typingUsers } = get();
      const chatTyping = typingUsers[data.chat_id] || [];
      
      if (data.is_typing) {
        if (!chatTyping.includes(data.user_id)) {
          set({
            typingUsers: {
              ...typingUsers,
              [data.chat_id]: [...chatTyping, data.user_id],
            },
          });
        }
      } else {
        set({
          typingUsers: {
            ...typingUsers,
            [data.chat_id]: chatTyping.filter(id => id !== data.user_id),
          },
        });
      }
    });

    socket.on('user_status', (data: { user_id: string; status: 'online' | 'offline' }) => {
      // Handle user status updates
      console.log('User status update:', data);
    });

    socket.on('online_users', (data: { chat_id: string; online_users: string[] }) => {
      const { onlineUsers } = get();
      set({
        onlineUsers: {
          ...onlineUsers,
          [data.chat_id]: data.online_users,
        },
      });
    });

    set({ socket });
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ socket: null, isConnected: false });
    }
  },

  setActiveChat: (chat) => {
    const { socket } = get();
    if (socket && chat) {
      socket.emit('join_chat', { chat_id: chat.id });
    }
    set({ activeChat: chat });
  },

  sendMessage: (chatId, content, replyTo) => {
    const { socket } = get();
    if (socket) {
      socket.emit('send_message', {
        chat_id: chatId,
        content,
        content_type: 'text',
        reply_to: replyTo,
      });
    }
  },

  startTyping: (chatId) => {
    const { socket } = get();
    if (socket) {
      socket.emit('typing_start', { chat_id: chatId });
    }
  },

  stopTyping: (chatId) => {
    const { socket } = get();
    if (socket) {
      socket.emit('typing_stop', { chat_id: chatId });
    }
  },

  addMessage: (message) => {
    const { messages } = get();
    const chatMessages = messages[message.chat_id] || [];
    
    set({
      messages: {
        ...messages,
        [message.chat_id]: [...chatMessages, message],
      },
    });
  },

  setChats: (chats) => {
    set({ chats });
  },

  setMessages: (chatId, newMessages) => {
    const { messages } = get();
    set({
      messages: {
        ...messages,
        [chatId]: newMessages,
      },
    });
  },
}));