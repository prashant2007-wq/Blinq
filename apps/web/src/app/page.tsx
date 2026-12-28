import dynamic from "next/dynamic";
import { Footer } from "@/components/landing/Footer";
import { HeroSection } from "@/components/landing/HeroSection";
import { LaunchCtaSection } from "@/components/landing/LaunchCtaSection";
import { Navbar } from "@/components/landing/Navbar";

const MessagingShowcase = dynamic(() =>
  import("@/components/landing/MessagingShowcase").then((mod) => mod.MessagingShowcase),
);

const CallsAndFiltersShowcase = dynamic(() =>
  import("@/components/landing/CallsAndFiltersShowcase").then((mod) => mod.CallsAndFiltersShowcase),
);

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F5F6FA] text-slate-950 transition-colors duration-200 dark:bg-[#07070F] dark:text-white">
      <Navbar />
      <main>
        <HeroSection />
        <MessagingShowcase />
        <CallsAndFiltersShowcase />
        <LaunchCtaSection />
      </main>
      <Footer />
    </div>
  );
}
