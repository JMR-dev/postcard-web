import Dexie, { type EntityTable } from 'dexie';

export interface ConversationEntity {
  id: string;
  participantName: string;
  participantAvatar?: string;
  unreadCount: number;
  lastMessagePreview?: string;
  lastMessageTimestamp?: number;
  lastSequence?: number;
}

export interface MessageEntity {
  id: string; // Message UUID
  conversationId: string;
  senderId: string;
  text?: string;
  timestamp: number;
  sequence: number;
  type: string;
  mediaRef?: string;
  status: 'sending' | 'sent' | 'delivered' | 'read';
}

const db = new Dexie('PostcardDB') as Dexie & {
  conversations: EntityTable<ConversationEntity, 'id'>;
  messages: EntityTable<MessageEntity, 'id'>;
};

// Schema declaration
db.version(1).stores({
  conversations: 'id, lastMessageTimestamp',
  messages: 'id, conversationId, sequence, [conversationId+sequence]'
});

export { db };