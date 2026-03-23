import { useChatStore } from './store/chat';

export class WebSocketManager {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 6; // 1s, 2s, 4s, 8s, 16s, 30s
  private pingInterval: NodeJS.Timeout | null = null;
  private url: string;
  private isIntentionalDisconnect = false;

  constructor(url?: string) {
    if (url) {
      this.url = url;
    } else if (typeof window !== 'undefined') {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = process.env.NEXT_PUBLIC_WS_URL || window.location.host;
      this.url = `${protocol}//${host}/ws`;
    } else {
      this.url = 'ws://localhost:8080/ws';
    }
  }

  connect() {
    if (typeof window === 'undefined') return; // Do not connect during SSR
    if (this.ws?.readyState === WebSocket.OPEN || this.ws?.readyState === WebSocket.CONNECTING) return;
    
    this.isIntentionalDisconnect = false;
    useChatStore.getState().setConnectionStatus('connecting');

    try {
      this.ws = new WebSocket(this.url);
      
      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      this.ws.onerror = this.handleError.bind(this);
    } catch (e) {
      console.error('WebSocket connection failed', e);
      this.scheduleReconnect();
    }
  }

  disconnect() {
    this.isIntentionalDisconnect = true;
    if (this.pingInterval) clearInterval(this.pingInterval);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    useChatStore.getState().setConnectionStatus('disconnected');
  }

  send(payload: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    } else {
      console.warn('Cannot send, WebSocket not open');
    }
  }

  private handleOpen() {
    this.reconnectAttempts = 0;
    useChatStore.getState().setConnectionStatus('connected');
    
    this.startPing();
    this.sync();
  }

  private sync() {
    useChatStore.getState().setConnectionStatus('syncing');
    const state = useChatStore.getState();
    const syncState: Record<string, number> = {};
    
    state.conversations.forEach((convo) => {
      if (convo.lastSequence !== undefined) {
        syncState[convo.id] = convo.lastSequence;
      }
    });

    this.send({ type: 'Sync', payload: { state: syncState } });
  }

  private handleMessage(event: MessageEvent) {
    try {
      const data = JSON.parse(event.data);
      const store = useChatStore.getState();

      switch (data.type) {
        case 'NewMessage':
          store.upsertMessage(data.payload);
          // Update conversation preview and sequence
          const convo = store.conversations.get(data.payload.conversationId);
          if (convo) {
            store.upsertConversation({
              ...convo,
              lastMessagePreview: data.payload.text || data.payload.type,
              lastMessageTimestamp: data.payload.timestamp,
              lastSequence: Math.max(convo.lastSequence || 0, data.payload.sequence),
            });
          }
          break;
        case 'TypingIndicator':
          store.setTyping(data.payload.conversationId, data.payload.active);
          break;
        case 'PresenceUpdate':
          store.setPresence(data.payload.userId, data.payload.status, data.payload.lastSeen);
          break;
        case 'SyncComplete':
          store.setConnectionStatus('connected');
          break;
        case 'MessageEcho':
          // Reconcile optimistic message
          store.upsertMessage({
            ...data.payload,
            status: 'sent'
          });
          break;
        case 'Pong':
          // Optional: Handle latency metrics
          break;
        default:
          console.debug('Unhandled WS message type:', data.type);
      }
    } catch (e) {
      console.error('Error parsing WS message', e);
    }
  }

  private handleClose(event: CloseEvent) {
    if (this.pingInterval) clearInterval(this.pingInterval);
    useChatStore.getState().setConnectionStatus('disconnected');
    
    if (!this.isIntentionalDisconnect) {
      this.scheduleReconnect();
    }
  }

  private handleError(error: Event) {
    console.error('WebSocket error', error);
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached. Giving up.');
      return;
    }

    const backoffTime = Math.min(Math.pow(2, this.reconnectAttempts) * 1000, 30000);
    this.reconnectAttempts++;

    console.log(`Reconnecting in ${backoffTime}ms (Attempt ${this.reconnectAttempts})`);
    setTimeout(() => this.connect(), backoffTime);
  }

  private startPing() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.pingInterval = setInterval(() => {
      this.send({ type: 'Ping' });
    }, 25000);
  }
}

export const wsManager = new WebSocketManager();