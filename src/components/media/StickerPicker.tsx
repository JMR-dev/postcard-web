"use client";

import { useState, useRef, useEffect } from "react";
import { Smile } from "lucide-react";
import { useChatStore } from "@/lib/store/chat";
import { wsManager } from "@/lib/ws";

export function StickerPicker({ conversationId }: { conversationId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Mock sticker pack data
  const stickers = ["😀", "🎉", "🔥", "🚀", "❤️", "🌟", "😂", "👍", "👀", "🙌", "💯", "🎈"];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const sendSticker = (sticker: string) => {
    const messageId = crypto.randomUUID();
    
    useChatStore.getState().upsertMessage({
      id: messageId,
      conversationId,
      senderId: "me",
      timestamp: Date.now(),
      sequence: Date.now(),
      type: "sticker",
      text: sticker,
      status: "sending"
    });

    wsManager.send({
      type: "SendMessage",
      payload: {
        id: messageId,
        conversationId,
        type: "sticker",
        text: sticker
      }
    });

    setIsOpen(false);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button 
        type="button" 
        onClick={() => setIsOpen(!isOpen)}
        className="hover:text-gray-600 rounded-full p-2 hover:bg-gray-100 transition-colors"
      >
        <Smile className="h-5 w-5" />
      </button>

      {isOpen && (
        <div className="absolute bottom-full left-0 mb-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg p-2 grid grid-cols-4 gap-2 z-50">
          {stickers.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => sendSticker(s)}
              className="text-3xl hover:bg-gray-100 rounded-md p-1 flex items-center justify-center transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}