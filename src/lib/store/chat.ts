import { create } from 'zustand';
import { ConversationEntity, MessageEntity, db } from '../db';

interface ChatState {
  conversations: Map<string, ConversationEntity>;
  messages: Map<string, MessageEntity[]>;
  typing: Map<string, { userId: string; active: boolean; timeout?: NodeJS.Timeout }>;
  presence: Map<string, { status: string; lastSeen: number }>;
  connection: { status: 'connecting' | 'connected' | 'disconnected' | 'syncing' };
  
  // Actions
  setConnectionStatus: (status: ChatState['connection']['status']) => void;
  upsertConversation: (conversation: ConversationEntity) => void;
  upsertMessage: (message: MessageEntity) => void;
  setMessages: (conversationId: string, messages: MessageEntity[]) => void;
  setTyping: (conversationId: string, active: boolean) => void;
  setPresence: (userId: string, status: string, lastSeen: number) => void;
  hydrateFromDb: () => Promise<void>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: new Map(),
  messages: new Map(),
  typing: new Map(),
  presence: new Map(),
  connection: { status: 'disconnected' },

  setConnectionStatus: (status) => set({ connection: { status } }),
  
  upsertConversation: (conversation) => {
    set((state) => {
      const newMap = new Map(state.conversations);
      newMap.set(conversation.id, {
        ...(newMap.get(conversation.id) || {}),
        ...conversation
      });
      return { conversations: newMap };
    });
    // Persist
    db.conversations.put(conversation).catch(console.error);
  },

  upsertMessage: (message) => {
    set((state) => {
      const newMap = new Map(state.messages);
      const convMessages = newMap.get(message.conversationId) || [];
      // Insert and keep sorted by sequence
      const existingIdx = convMessages.findIndex(m => m.id === message.id);
      if (existingIdx >= 0) {
        convMessages[existingIdx] = message;
      } else {
        convMessages.push(message);
        // Using sort for simplicity; for large arrays, inserting at right index is better
        convMessages.sort((a, b) => a.sequence - b.sequence);
      }
      newMap.set(message.conversationId, [...convMessages]);
      return { messages: newMap };
    });
    // Persist
    db.messages.put(message).catch(console.error);
  },

  setMessages: (conversationId, messages) => {
    set((state) => {
      const newMap = new Map(state.messages);
      newMap.set(conversationId, messages);
      return { messages: newMap };
    });
  },

  setTyping: (conversationId, active) => {
    set((state) => {
      const newTyping = new Map(state.typing);
      const current = newTyping.get(conversationId);
      if (current?.timeout) clearTimeout(current.timeout);
      
      let timeout;
      if (active) {
        timeout = setTimeout(() => {
          get().setTyping(conversationId, false);
        }, 3000);
      }
      
      newTyping.set(conversationId, { userId: conversationId, active, timeout });
      return { typing: newTyping };
    });
  },

  setPresence: (userId, status, lastSeen) => {
    set((state) => {
      const newPresence = new Map(state.presence);
      newPresence.set(userId, { status, lastSeen });
      return { presence: newPresence };
    });
  },

  hydrateFromDb: async () => {
    try {
      const convos = await db.conversations.toArray();
      const msgs = await db.messages.orderBy('sequence').toArray();
      
      const convoMap = new Map();
      convos.forEach(c => convoMap.set(c.id, c));
      
      const msgsMap = new Map();
      msgs.forEach(m => {
        if (!msgsMap.has(m.conversationId)) msgsMap.set(m.conversationId, []);
        msgsMap.get(m.conversationId).push(m);
      });

      set({ conversations: convoMap, messages: msgsMap });
    } catch (e) {
      console.error("Failed to hydrate from DB", e);
    }
  }
}));