import { useSyncExternalStore } from "react";

/** Live value of a CSS media query. Server render assumes false. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** The OS "reduce motion" setting. */
export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");

/** A real mouse or trackpad (not touch). */
export const useFinePointer = () => useMediaQuery("(hover: hover) and (pointer: fine)");
