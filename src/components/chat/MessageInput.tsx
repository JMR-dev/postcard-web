"use client";

import { useState, useRef } from "react";
import { useChatStore } from "@/lib/store/chat";
import { wsManager } from "@/lib/ws";
import { Send, Mic } from "lucide-react";
import { MediaUploader } from "../media/MediaUploader";
import { StickerPicker } from "../media/StickerPicker";

export function MessageInput({ conversationId }: { conversationId: string }) {
  const [text, setText] = useState("");
  const typingRef = useRef<NodeJS.Timeout | null>(null);
  
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    const messageId = crypto.randomUUID();
    const payload = {
      id: messageId,
      conversationId,
      senderId: "me", // Temporary stub for current user
      text: text.trim(),
      timestamp: Date.now(),
      sequence: Date.now(), // Optimistic sequence
      type: "text",
      status: "sending" as const
    };

    // Optimistic update
    useChatStore.getState().upsertMessage(payload);

    // Send to WS
    wsManager.send({
      type: "SendMessage",
      payload: {
        id: messageId,
        conversationId,
        text: text.trim(),
        type: "text"
      }
    });

    setText("");
    
    // Stop typing
    if (typingRef.current) clearTimeout(typingRef.current);
    wsManager.send({
      type: "TypingIndicator",
      payload: { conversationId, active: false }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
      return;
    }

    // Typing indicator logic
    if (typingRef.current) clearTimeout(typingRef.current);
    
    wsManager.send({
      type: "TypingIndicator",
      payload: { conversationId, active: true }
    });

    typingRef.current = setTimeout(() => {
      wsManager.send({
        type: "TypingIndicator",
        payload: { conversationId, active: false }
      });
    }, 3000);
  };

  return (
    <div className="border-t border-gray-200 bg-white p-4">
      <form onSubmit={handleSend} className="flex items-end space-x-3">
        <div className="flex space-x-1 pb-2 text-gray-400">
          <MediaUploader conversationId={conversationId} />
          <StickerPicker conversationId={conversationId} />
          <button type="button" className="hover:text-gray-600 rounded-full p-2 hover:bg-gray-100 transition-colors">
            <Mic className="h-5 w-5" />
          </button>
        </div>
        
        <div className="flex-1 rounded-2xl bg-gray-100 px-4 py-2 border border-transparent focus-within:border-gray-300 focus-within:bg-white transition-colors">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message..."
            rows={1}
            className="w-full bg-transparent outline-none placeholder:text-gray-500 text-sm resize-none max-h-32 pt-1"
          />
        </div>
        
        <button
          type="submit"
          disabled={!text.trim()}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-500 disabled:bg-gray-200 disabled:text-gray-400 transition-colors mb-0.5 flex-shrink-0"
        >
          <Send className="h-4 w-4 ml-0.5" />
        </button>
      </form>
    </div>
  );
}