import { create } from "zustand";

type State = {
  /** True once the 3D character has loaded and rendered (hides the loader, fades the canvas in). */
  sceneReady: boolean;
  /** Character is off-screen and settled, so the canvas can stop rendering. */
  parked: boolean;
  /** Pointer is over the character (cursor grows). */
  hoverCharacter: boolean;
  /** No GPU (or WebGL failed): no 3D, static hero. See NO_GPU_CHECK in app/layout.tsx. */
  no3d: boolean;
  /** Gyroscope state on touch devices. */
  gyro: "unknown" | "needs-permission" | "on" | "unavailable";
  set: (p: Partial<Omit<State, "set">>) => void;
};

/**
 * Why zustand and not React context: the 3D render loop reads this 60x per second with
 * useStore.getState(), which never re-renders React. Context would re-render every consumer.
 */
export const useStore = create<State>((set) => ({
  sceneReady: false,
  parked: false,
  hoverCharacter: false,
  no3d: false,
  gyro: "unknown",
  set: (p) => set(p),
}));
