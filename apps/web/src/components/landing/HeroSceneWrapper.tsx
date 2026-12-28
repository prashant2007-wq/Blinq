"use client";

import dynamic from "next/dynamic";
import { useDeviceCapability } from "@/hooks/useDeviceCapability";
import { FallbackHero } from "./FallbackHero";

const LazyHeroCanvas3D = dynamic(() => import("./HeroCanvas3D"), {
  ssr: false,
  loading: () => <FallbackHero />,
});

/** Selects between lazy-loaded 3D glass shapes and the static fallback on weak devices. */
export function HeroSceneWrapper() {
  const { canRender3D } = useDeviceCapability();

  if (!canRender3D) {
    return <FallbackHero />;
  }

  return <LazyHeroCanvas3D />;
}
