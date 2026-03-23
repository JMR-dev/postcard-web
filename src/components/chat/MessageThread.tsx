"use client";

import { useChatStore } from "@/lib/store/chat";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Check, CheckCheck, Clock } from "lucide-react";

export function MessageThread({ conversationId }: { conversationId: string }) {
  const messages = useChatStore((state) => state.messages.get(conversationId) || []);
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isScrolledUp, setIsScrolledUp] = useState(false);

  // Auto-scroll logic
  useEffect(() => {
    if (!isScrolledUp) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isScrolledUp]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    // Check if we are near the bottom (within 50px)
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 50;
    setIsScrolledUp(!isNearBottom);
  };

  return (
    <div 
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto p-4 space-y-4"
    >
      {messages.length === 0 ? (
        <div className="h-full flex items-center justify-center text-gray-500 text-sm">
          No messages yet. Send a message to start the conversation!
        </div>
      ) : (
        messages.map((msg) => {
          // Temporarily assuming "me" is the current user. In a real app, this comes from an Auth Context.
          const isMine = msg.senderId === "me"; 
          
          return (
            <div
              key={msg.id}
              className={clsx(
                "flex flex-col max-w-[75%]",
                isMine ? "ml-auto items-end" : "mr-auto items-start"
              )}
            >
              <div
                className={clsx(
                  "rounded-2xl px-4 py-2",
                  isMine ? "bg-blue-600 text-white rounded-br-sm" : "bg-white text-gray-900 shadow-sm ring-1 ring-gray-100 rounded-bl-sm"
                )}
              >
                {msg.type === "text" && <p className="text-sm">{msg.text}</p>}
                {msg.type === "image" && (
                  <div className="relative">
                    {msg.status === "sending" && !msg.mediaRef ? (
                      <div className="w-32 h-32 bg-white/20 animate-pulse rounded-md" />
                    ) : (
                      <img src={msg.mediaRef} alt="Image" className="max-w-[200px] rounded-md object-cover" />
                    )}
                  </div>
                )}
                {msg.type === "audio" && (
                  <audio controls src={msg.mediaRef} className="h-8 max-w-[200px]" />
                )}
                {msg.type === "gif" && (
                  <video autoPlay loop muted playsInline src={msg.mediaRef} className="max-w-[200px] rounded-md" />
                )}
                {msg.type === "sticker" && (
                  <div className="text-[6rem] leading-none drop-shadow-sm">{msg.text}</div>
                )}
              </div>
              <div className="flex items-center mt-1 space-x-1 text-[10px] text-gray-500">
                <span>{new Intl.DateTimeFormat('default', { hour: 'numeric', minute: 'numeric' }).format(new Date(msg.timestamp))}</span>
                {isMine && (
                  <span>
                    {msg.status === "sending" && <Clock className="h-3 w-3" />}
                    {msg.status === "sent" && <Check className="h-3 w-3" />}
                    {msg.status === "delivered" && <CheckCheck className="h-3 w-3" />}
                    {msg.status === "read" && <CheckCheck className="h-3 w-3 text-blue-500" />}
                  </span>
                )}
              </div>
            </div>
          );
        })
      )}
      <div ref={bottomRef} className="h-1" />
    </div>
  );
}