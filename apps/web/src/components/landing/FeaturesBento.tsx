import { CheckCheck, Clock, FileAudio, MessageSquareHeart, ShieldBan, Users } from "lucide-react";
import { Badge, GlassCard } from "@/components/ui";

const bentoItems = [
  {
    icon: MessageSquareHeart,
    title: "Fast, expressive messaging",
    description:
      "Real-time 1:1 and group threads with replies, emoji reactions, inline edits, and soft deletes.",
    badge: "Socket.IO",
    accent: "violet" as const,
    span: "md:col-span-2",
  },
  {
    icon: Clock,
    title: "Disappearing messages",
    description:
      "Set custom self-destruct timers per conversation — from 30 seconds to 7 days — enforced server-side.",
    badge: "Ephemeral",
    accent: "cyan" as const,
    span: "",
  },
  {
    icon: FileAudio,
    title: "Voice notes & rich media",
    description:
      "Send crisp browser-recorded voice notes, high-res photos, and validated documents with strict size limits.",
    badge: "Cloudinary",
    accent: "cyan" as const,
    span: "",
  },
  {
    icon: CheckCheck,
    title: "Presence, typing & read receipts",
    description:
      "Redis-backed online status, live typing indicators, and accurate per-member read receipts.",
    badge: "Live Sync",
    accent: "violet" as const,
    span: "",
  },
  {
    icon: Users,
    title: "Group rooms built for focus",
    description:
      "Manage group titles, member roles, and instant alerts without noisy feeds or algorithmic distractions.",
    badge: "Groups",
    accent: "violet" as const,
    span: "",
  },
  {
    icon: ShieldBan,
    title: "Contacts-only calls & instant block",
    description:
      "Only accepted contacts can ring your device. Block unwanted accounts in one tap across chats and calls.",
    badge: "Protected",
    accent: "cyan" as const,
    span: "md:col-span-2",
  },
];

/** Bento grid showcasing Blinq's real-time messaging and privacy controls. */
export function FeaturesBento() {
  return (
    <section id="features" className="relative px-4 py-24 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div data-reveal className="max-w-2xl space-y-3">
          <Badge tone="violet">Built for Speed</Badge>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Everything real-time chat needs. Nothing it doesn&apos;t.
          </h2>
          <p className="text-base text-slate-400 sm:text-lg">
            Chat screens stay light and legible while preserving every modern messaging workflow.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-4">
          {bentoItems.map((item) => {
            const Icon = item.icon;
            return (
              <GlassCard
                key={item.title}
                data-reveal
                interactive
                className={`flex flex-col justify-between p-6 ${item.span}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-cyan-300">
                      <Icon className="h-5 w-5" />
                    </span>
                    <Badge tone={item.accent}>{item.badge}</Badge>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.description}</p>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
