"use client";

import { useChatStore } from "@/lib/store/chat";

export function TypingIndicator({ conversationId }: { conversationId: string }) {
  const isTyping = useChatStore((state) => state.typing.get(conversationId)?.active);
  const convo = useChatStore((state) => state.conversations.get(conversationId));

  if (!isTyping || !convo) return null;

  return (
    <div className="px-4 py-1.5 text-xs text-gray-500 bg-white border-t border-gray-100 italic flex items-center gap-2">
      <div className="flex space-x-1">
        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      {convo.participantName} is typing...
    </div>
  );
}