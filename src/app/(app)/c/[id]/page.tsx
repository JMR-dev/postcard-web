import { MessageThread } from "@/components/chat/MessageThread";
import { MessageInput } from "@/components/chat/MessageInput";
import { TypingIndicator } from "@/components/chat/TypingIndicator";

export default async function ChatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const { id } = resolvedParams;

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center border-b border-gray-200 px-6 py-4 shadow-sm z-10 bg-white">
        <h2 className="text-lg font-semibold text-gray-900">Chat Session</h2>
      </div>

      <MessageThread conversationId={id} />
      <TypingIndicator conversationId={id} />
      <MessageInput conversationId={id} />
    </div>
  );
}