import { create } from "zustand";

export type SectionId = "hero" | "about" | "experience" | "work" | "projects" | "skills" | "contact";

type State = {
  /** Section currently in the middle of the viewport. Drives camera + character placement. */
  section: SectionId;
  /** True once the 3D scene has rendered its first frame (hides the loader). */
  sceneReady: boolean;
  /** Character is off-screen and settled, so the canvas can stop rendering. */
  parked: boolean;
  /** Pointer is over the character (cursor grows). */
  hoverCharacter: boolean;
  /** Gyroscope state on touch devices. */
  gyro: "unknown" | "needs-permission" | "on" | "unavailable";
  setSection: (s: SectionId) => void;
  set: (p: Partial<Omit<State, "set" | "setSection">>) => void;
};

/**
 * Why zustand and not React context: the 3D render loop reads this 60x per second with
 * useStore.getState(), which never re-renders React. Context would re-render every consumer.
 */
export const useStore = create<State>((set) => ({
  section: "hero",
  sceneReady: false,
  parked: false,
  hoverCharacter: false,
  gyro: "unknown",
  setSection: (section) => set({ section }),
  set: (p) => set(p),
}));
