"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { gyroNeedsPermission, startGyroInput, startPointerInput } from "@/lib/input";
import { useStore } from "@/lib/store";

// three.js is ~900 KB minified, so it's split into its own chunk and never server-rendered.
const loadScene = () => import("./Scene");
const Scene = dynamic(loadScene, { ssr: false });

/**
 * If WebGL fails (old device, no GPU), hide the loader, switch to the static hero and keep the
 * page working. Normally the inline check in app/layout.tsx catches "no GPU" before this loads.
 */
class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    document.documentElement.classList.add("no-3d");
    useStore.getState().set({ sceneReady: true, no3d: true });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Mounts the 3D scene once the page's text has painted.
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

    // No GPU (inline check in app/layout.tsx) or no WebGL at all: don't even download three.js.
    if (document.documentElement.classList.contains("no-3d") || !("WebGLRenderingContext" in window)) {
      document.documentElement.classList.add("no-3d");
      useStore.getState().set({ sceneReady: true, no3d: true }); // hide loader, static hero
      return () => {
        stopPointer();
        stopGyro();
      };
    }

    // Start right after the page has painted (or within 1 s), so the character is there
    // almost immediately without delaying the text.
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setLoad(true), { timeout: 1000 });
    return () => {
      cancelIdle(id);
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
