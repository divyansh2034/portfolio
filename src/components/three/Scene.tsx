"use client";

import { useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { input } from "@/lib/input";
import { CAM, HIDDEN_SECTIONS, placementFor } from "@/lib/layout";
import { useStore } from "@/lib/store";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { Character } from "./Character";

const { damp } = THREE.MathUtils;

/** Damps the camera toward each section's angle, plus a small parallax from the cursor. */
function CameraRig({ reduced }: { reduced: boolean }) {
  const size = useThree((s) => s.size);
  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const p = placementFor(useStore.getState().section, size.width, size.height);
    const k = reduced ? 1000 : 2.5;
    const par = reduced || input.source === "auto" ? 0 : 1;
    camera.position.x = damp(camera.position.x, input.x * 0.18 * par, k, dt);
    camera.position.y = damp(camera.position.y, p.camY + input.y * 0.1 * par, k, dt);
    camera.position.z = damp(camera.position.z, p.camZ, k, dt);
    camera.lookAt(camera.position.x * 0.5, CAM.lookY, 0);
  });
  return null;
}

export default function Scene() {
  const reduced = useReducedMotion();
  const section = useStore((s) => s.section);
  const parked = useStore((s) => s.parked);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, 2));
  // Character is off-screen and settled → stop rendering entirely (saves battery and GPU).
  const frameloop = parked && HIDDEN_SECTIONS.has(section) ? "never" : "always";

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      <Canvas
        // Listen on <body> so the canvas can sit behind the page and still get clicks.
        eventSource={document.body}
        eventPrefix="client"
        frameloop={frameloop}
        dpr={dpr}
        camera={{ fov: CAM.fov, position: [0, CAM.lookY, CAM.dist], near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={() => requestAnimationFrame(() => useStore.getState().set({ sceneReady: true }))}
      >
        {/* Drops resolution on slow GPUs to hold the frame rate; never above 2x. */}
        <PerformanceMonitor
          onDecline={() => setDpr(1)}
          onIncline={() => setDpr(Math.min(window.devicePixelRatio, 2))}
        />
        <ambientLight intensity={1.1} />
        <directionalLight position={[3, 5, 4]} intensity={2.4} />
        {/* Rim lights from behind: lime on one side, cool violet on the other */}
        <directionalLight position={[-4, 3, -3]} intensity={1.6} color="#c8ff3c" />
        <directionalLight position={[4, 2, -4]} intensity={1.1} color="#8f8cff" />
        <CameraRig reduced={reduced} />
        <Character reduced={reduced} />
      </Canvas>
    </div>
  );
}
