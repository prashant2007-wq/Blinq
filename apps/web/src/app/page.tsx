import { CallsShowcase } from "@/components/landing/CallsShowcase";
import { FeaturesBento } from "@/components/landing/FeaturesBento";
import { Footer } from "@/components/landing/Footer";
import { HeroSection } from "@/components/landing/HeroSection";
import { Navbar } from "@/components/landing/Navbar";
import { SecuritySection } from "@/components/landing/SecuritySection";
import { SmoothScrollProvider } from "@/components/landing/SmoothScrollProvider";

export default function HomePage() {
  return (
    <SmoothScrollProvider>
      <div className="min-h-screen bg-[#07070F] text-slate-100">
        <Navbar />
        <main>
          <HeroSection />
          <FeaturesBento />
          <CallsShowcase />
          <SecuritySection />
        </main>
        <Footer />
      </div>
    </SmoothScrollProvider>
  );
}
