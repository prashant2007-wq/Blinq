import { SettingsPanel } from "@/components/settings/SettingsPanel";

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-slate-950 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
          Customize theme, review call rules, and manage your session.
        </p>
      </div>
      <SettingsPanel />
    </div>
  );
}
