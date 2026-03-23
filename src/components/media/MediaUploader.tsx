"use client";

import { useRef, useState } from "react";
import { Image as ImageIcon, Loader2 } from "lucide-react";
import { useChatStore } from "@/lib/store/chat";
import { wsManager } from "@/lib/ws";

export function MediaUploader({ conversationId }: { conversationId: string }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    try {
      const messageId = crypto.randomUUID();
      let type = "image";
      if (file.type.startsWith("audio/")) type = "audio";
      if (file.type === "image/gif") type = "gif";

      // 1. Optimistic message with "sending" state and missing mediaRef
      useChatStore.getState().upsertMessage({
        id: messageId,
        conversationId,
        senderId: "me", // Temporary stub
        timestamp: Date.now(),
        sequence: Date.now(),
        type,
        status: "sending"
      });

      // 2. Upload to REST API (Simulated with a timeout)
      // In a real implementation:
      // const formData = new FormData(); 
      // formData.append("file", file); 
      // await fetch('/api/media/upload', ...)
      await new Promise(res => setTimeout(res, 1500));
      
      // Simulate getting a CDN URL or media ref back from the server
      const mockMediaUrl = URL.createObjectURL(file);

      // 3. Send SendMessage WS frame with the uploaded reference
      wsManager.send({
        type: "SendMessage",
        payload: {
          id: messageId,
          conversationId,
          type,
          mediaRef: mockMediaUrl
        }
      });

      // Optimistically reconcile the mock media URL so it shows up immediately 
      useChatStore.getState().upsertMessage({
        id: messageId,
        conversationId,
        senderId: "me",
        timestamp: Date.now(),
        sequence: Date.now(),
        type,
        mediaRef: mockMediaUrl,
        status: "sent"
      });

    } catch (e) {
      console.error("Upload failed", e);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*,audio/*,video/mp4"
        onChange={handleFileChange}
      />
      <button 
        type="button" 
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        className="hover:text-gray-600 rounded-full p-2 hover:bg-gray-100 transition-colors disabled:opacity-50"
      >
        {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImageIcon className="h-5 w-5" />}
      </button>
    </>
  );
}