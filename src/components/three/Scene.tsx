"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { input } from "@/lib/input";
import { cameraAt, intro, introProgress, measureIntro, MOBILE_PX } from "@/lib/choreo";
import { useStore } from "@/lib/store";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { Figure } from "./Figure";

const { damp, smoothstep } = THREE.MathUtils;

/** Moves the camera along the intro path for the current scroll position, plus a little cursor parallax. */
function CameraRig({ reduced }: { reduced: boolean }) {
  const st = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3(), cur: new THREE.Vector3(), started: false });

  useFrame(({ camera, size }, rawDt) => {
    const s = st.current;
    const cam = camera as THREE.PerspectiveCamera;
    const dt = Math.min(rawDt, 1 / 20);
    const p = reduced ? 0 : introProgress(window.scrollY);
    const fov = cameraAt(p, size.width < MOBILE_PX, s.pos, s.look);
    const parallax = reduced || input.source === "auto" ? 0 : 1;
    s.pos.x += input.x * 0.12 * parallax;
    s.pos.y += input.y * 0.06 * parallax;

    // Damped, so a mouse wheel's steps turn into a smooth glide. Snaps into place on the first frame.
    const k = !s.started || reduced ? 1000 : 7;
    s.started = true;
    cam.position.set(damp(cam.position.x, s.pos.x, k, dt), damp(cam.position.y, s.pos.y, k, dt), damp(cam.position.z, s.pos.z, k, dt));
    s.cur.set(damp(s.cur.x, s.look.x, k, dt), damp(s.cur.y, s.look.y, k, dt), damp(s.cur.z, s.look.z, k, dt));
    cam.lookAt(s.cur);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = damp(cam.fov, fov, k, dt);
      cam.updateProjectionMatrix();
    }
  });
  return null;
}

export default function Scene() {
  const reduced = useReducedMotion();
  const parked = useStore((s) => s.parked);
  const ready = useStore((s) => s.sceneReady);
  const fadeRef = useRef<HTMLDivElement>(null);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, 2));

  useEffect(() => {
    // Fades the scene out as the intro ends, and stops rendering once it's gone.
    // Runs on scroll, outside React: a style write per scroll event, no re-render.
    const update = () => {
      const y = window.scrollY;
      const done = reduced
        ? (y - intro.top) / (intro.bottom - intro.top) // short hero: fade as it scrolls away
        : smoothstep(introProgress(y), 0.95, 1); // after the figure has dissolved (Figure.tsx) and the trail has had its shot
      const fade = 1 - Math.min(Math.max(done, 0), 1);
      if (fadeRef.current) fadeRef.current.style.opacity = String(fade);
      const park = fade < 0.001;
      if (park !== useStore.getState().parked) useStore.getState().set({ parked: park });
    };
    measureIntro();
    update();
    const ro = new ResizeObserver(() => {
      measureIntro();
      update();
    });
    ro.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [reduced]);

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
    >
      <div ref={fadeRef} className="absolute inset-0">
        <Canvas
          // Listen on <body> so the canvas can sit behind the page and still get clicks.
          eventSource={document.body}
          eventPrefix="client"
          frameloop={parked ? "never" : "always"}
          dpr={dpr}
          camera={{ fov: 46, position: [0, 1, 3], near: 0.05, far: 60 }}
          // failIfMajorPerformanceCaveat: refuse to draw on the CPU (no GPU); the error boundary then
          // switches to the static hero. Backup for the inline check in app/layout.tsx.
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true }}
        >
          {/* Drops resolution on slow GPUs to hold the frame rate; never above 2x. */}
          <PerformanceMonitor
            onDecline={() => setDpr(1)}
            onIncline={() => setDpr(Math.min(window.devicePixelRatio, 2))}
          />
          <CameraRig reduced={reduced} />
          <Suspense fallback={null}>
            <Figure reduced={reduced} />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}
