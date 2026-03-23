"use client";

import { useChatStore } from "@/lib/store/chat";
import clsx from "clsx";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { wsManager } from "@/lib/ws";

function formatTime(timestamp?: number) {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return new Intl.DateTimeFormat('default', { hour: 'numeric', minute: 'numeric' }).format(date);
}

export function ConversationList() {
  const conversations = useChatStore((state) => Array.from(state.conversations.values()));
  const connectionStatus = useChatStore((state) => state.connection.status);
  const hydrateFromDb = useChatStore((state) => state.hydrateFromDb);
  const params = useParams();
  const currentConversationId = params.id as string | undefined;

  // Hydrate store from Dexie and connect WebSocket on mount
  useEffect(() => {
    hydrateFromDb().then(() => {
      wsManager.connect();
    });
    
    return () => {
      // Optional: disconnect on unmount if appropriate for the app lifecycle
    };
  }, [hydrateFromDb]);

  // Sort by most recent
  const sorted = [...conversations].sort((a, b) => {
    return (b.lastMessageTimestamp || 0) - (a.lastMessageTimestamp || 0);
  });

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-4">
        <h2 className="text-lg font-semibold text-gray-900">Chats</h2>
        <span className={clsx(
          "h-2 w-2 rounded-full",
          connectionStatus === "connected" ? "bg-green-500" :
          connectionStatus === "connecting" || connectionStatus === "syncing" ? "bg-yellow-500" :
          "bg-red-500"
        )} title={`Status: ${connectionStatus}`} />
      </div>
      <div className="flex-1 overflow-y-auto">
        {sorted.length === 0 ? (
          <div className="p-4 text-sm text-gray-500 text-center">
            No conversations yet.
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {sorted.map((convo) => (
              <li key={convo.id}>
                <Link 
                  href={`/c/${convo.id}`}
                  className={clsx(
                    "block px-4 py-4 hover:bg-gray-50",
                    currentConversationId === convo.id && "bg-blue-50"
                  )}
                >
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      {convo.participantAvatar ? (
                        <img className="h-10 w-10 rounded-full object-cover" src={convo.participantAvatar} alt="" />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-bold">
                          {convo.participantName.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {convo.participantName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatTime(convo.lastMessageTimestamp)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="truncate text-sm text-gray-500">
                          {convo.lastMessagePreview || "No messages yet"}
                        </p>
                        {convo.unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center rounded-full bg-blue-600 px-2 py-0.5 text-xs font-medium text-white">
                            {convo.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}