import { ChatThread } from "@/components/chat/ChatThread";
import { ConversationSidebar } from "@/components/chat/ConversationSidebar";

export default async function ChatDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex h-[calc(100vh-3.5rem)] md:h-screen">
      <div className="hidden md:flex">
        <ConversationSidebar activeConversationId={id} />
      </div>
      <ChatThread conversationId={id} />
    </div>
  );
}
