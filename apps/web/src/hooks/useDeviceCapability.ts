"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

export interface DeviceCapability {
  canRender3D: boolean;
  isLowPower: boolean;
  prefersReducedMotion: boolean;
}

/** Determines whether the device supports smooth WebGL 3D rendering. */
export function useDeviceCapability(): DeviceCapability {
  const prefersReducedMotion = useReducedMotion();
  const [isLowPower, setIsLowPower] = useState(true);

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsLowPower(true);
      return;
    }

    const cores = navigator.hardwareConcurrency ?? 4;
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;

    let hasWebGL = false;
    try {
      const canvas = document.createElement("canvas");
      hasWebGL = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      hasWebGL = false;
    }

    const weakDevice = cores <= 2 || memory <= 2 || !hasWebGL;
    setIsLowPower(weakDevice);
  }, [prefersReducedMotion]);

  return {
    canRender3D: !isLowPower && !prefersReducedMotion,
    isLowPower,
    prefersReducedMotion,
  };
}
