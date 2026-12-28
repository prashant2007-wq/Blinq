"use client";

import { Float } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Mesh } from "three";

interface FloatingPrismProps {
  position: [number, number, number];
  scale: number;
  color: string;
  speed?: number;
  shape: "icosahedron" | "torus" | "octahedron";
}

function FloatingPrism({ position, scale, color, speed = 1, shape }: FloatingPrismProps) {
  const meshRef = useRef<Mesh>(null);

  useFrame((_state, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.x += delta * 0.18 * speed;
    meshRef.current.rotation.y += delta * 0.24 * speed;
  });

  return (
    <Float speed={1.6 * speed} rotationIntensity={0.45} floatIntensity={0.9}>
      <mesh ref={meshRef} position={position} scale={scale}>
        {shape === "icosahedron" && <icosahedronGeometry args={[1, 0]} />}
        {shape === "torus" && <torusGeometry args={[0.9, 0.28, 24, 64]} />}
        {shape === "octahedron" && <octahedronGeometry args={[1, 0]} />}
        <meshPhysicalMaterial
          color={color}
          roughness={0.14}
          metalness={0.1}
          transmission={0.72}
          thickness={1.4}
          ior={1.45}
          transparent
          opacity={0.86}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>
    </Float>
  );
}

function CursorParallaxRig() {
  const rigRef = useRef<Group>(null);

  useFrame(({ pointer }) => {
    if (!rigRef.current) return;
    const targetX = pointer.x * 0.45;
    const targetY = pointer.y * 0.3;
    rigRef.current.position.x += (targetX - rigRef.current.position.x) * 0.05;
    rigRef.current.position.y += (targetY - rigRef.current.position.y) * 0.05;
    rigRef.current.rotation.y += (pointer.x * 0.18 - rigRef.current.rotation.y) * 0.04;
    rigRef.current.rotation.x += (-pointer.y * 0.12 - rigRef.current.rotation.x) * 0.04;
  });

  return (
    <group ref={rigRef}>
      <FloatingPrism position={[2.2, 0.5, -0.8]} scale={1.15} color="#8B5CF6" shape="icosahedron" />
      <FloatingPrism
        position={[-2.4, -0.6, -1.2]}
        scale={0.95}
        color="#22D3EE"
        speed={1.15}
        shape="torus"
      />
      <FloatingPrism
        position={[0.4, -1.7, -1.8]}
        scale={0.72}
        color="#C4B5FD"
        speed={0.85}
        shape="octahedron"
      />
      <FloatingPrism
        position={[-1.4, 1.6, -2.2]}
        scale={0.62}
        color="#67E8F9"
        speed={1.25}
        shape="icosahedron"
      />
    </group>
  );
}

/** Interactive React Three Fiber glass shapes scene responding to cursor motion. */
export default function HeroCanvas3D() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 6.2], fov: 44 }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 6, 5]} intensity={1.8} color="#FFFFFF" />
        <pointLight position={[-4, 3, 2]} intensity={16} color="#8B5CF6" distance={14} />
        <pointLight position={[4, -3, 2]} intensity={14} color="#22D3EE" distance={14} />
        <CursorParallaxRig />
      </Canvas>
    </div>
  );
}
