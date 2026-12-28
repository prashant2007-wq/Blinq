import { CallRoom } from "@/components/call/CallRoom";

export default async function CallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CallRoom callId={id} />;
}
