"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { gyroNeedsPermission, startGyroInput, startPointerInput } from "@/lib/input";
import { useStore } from "@/lib/store";

// three.js is ~900 KB minified, so it's split into its own chunk and never server-rendered.
const loadScene = () => import("./Scene");
const Scene = dynamic(loadScene, { ssr: false });

/** Start the 3D after this long even if the visitor never moves, taps or scrolls. */
const FALLBACK_MS = 4000;

/** If WebGL fails (old device, disabled GPU), hide the loader and keep the page working. */
class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    useStore.getState().set({ sceneReady: true });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Mounts the 3D scene on the visitor's first interaction (or after a short fallback),
 * so the text and buttons are usable before three.js takes the main thread.
 *
 * Why not test WebGL by creating a canvas context first: that throwaway context alone
 * cost ~1.3 s of main-thread time in a throttled trace. The error boundary covers failure instead.
 */
export function SceneLoader() {
  const [load, setLoad] = useState(false);

  useEffect(() => {
    const stopPointer = startPointerInput();
    let stopGyro = () => {};
    if (window.matchMedia("(pointer: coarse)").matches) {
      if (gyroNeedsPermission()) useStore.getState().set({ gyro: "needs-permission" });
      else stopGyro = startGyroInput(() => useStore.getState().set({ gyro: "on" }));
    }

    if (!("WebGLRenderingContext" in window)) {
      useStore.getState().set({ sceneReady: true }); // no 3D possible: hide loader, page still works
      return () => {
        stopPointer();
        stopGyro();
      };
    }

    // Download the chunk now (network only, cheap), run it later.
    const prefetch = window.setTimeout(() => void loadScene(), 0);
    const events = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;
    const start = () => {
      setLoad(true);
      cleanupTriggers();
    };
    const timer = window.setTimeout(start, FALLBACK_MS);
    const cleanupTriggers = () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, start));
    };
    events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));

    return () => {
      window.clearTimeout(prefetch);
      cleanupTriggers();
      stopPointer();
      stopGyro();
    };
  }, []);

  return load ? (
    <SceneErrorBoundary>
      <Scene />
    </SceneErrorBoundary>
  ) : null;
}
