"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { useFinePointer, useReducedMotion } from "@/lib/useReducedMotion";

/**
 * Dot and ring sit exactly on the mouse; the ring grows over links and the character.
 * Only on devices with a real mouse, and never with reduced motion.
 */
export function Cursor() {
  const reduced = useReducedMotion();
  const enabled = useFinePointer() && !reduced;
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add("has-custom-cursor");
    let hovering = false;
    let visible = false;
    let raf = 0;
    // Position goes in the CSS `translate` property, not `transform`: the browser applies `scale`
    // (the hover grow) after `transform`, so a scaled ring placed with `transform` had its position
    // multiplied too and flew off-screen. `translate` + `scale` grows it around its own centre.
    // Centred on the mouse with negative margins (half its size), not translate(-50%).
    const place = (el: HTMLElement, x: number, y: number) => {
      el.style.translate = `${x}px ${y}px`;
    };

    const onMove = (e: PointerEvent) => {
      // Moved right here, not in an animation loop, so a slow 3D frame can't make them lag.
      place(dot.current!, e.clientX, e.clientY);
      place(ring.current!, e.clientX, e.clientY);
      if (!visible) {
        visible = true;
        dot.current!.style.opacity = ring.current!.style.opacity = "1";
      }
      const t = e.target as Element | null;
      hovering = !!t?.closest?.("a, button, [data-cursor='hover']");
    };
    const onLeave = () => {
      visible = false;
      dot.current!.style.opacity = ring.current!.style.opacity = "0";
    };
    // Only the "grow on hover" state needs a loop: hovering the 3D character comes from the render loop, not a DOM event.
    // Over the figure the ring gets a dark fill: a thin lime ring on top of thin lime stripes disappears.
    const loop = () => {
      const state = useStore.getState().hoverCharacter ? "figure" : hovering ? "link" : "none";
      ring.current!.style.scale = state === "none" ? "1" : "1.8";
      ring.current!.dataset.hover = state;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <>
      <div
        ref={ring}
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-[80] -mt-[18px] -ml-[18px] size-9 rounded-full border border-accent/70 opacity-0 data-[hover=figure]:border-accent data-[hover=figure]:bg-bg/75 data-[hover=link]:bg-accent/10"
        style={{ transition: "opacity .3s, background-color .3s, border-color .3s, scale .3s" }}
      />
      <div
        ref={dot}
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-[80] -mt-[3px] -ml-[3px] size-1.5 rounded-full bg-accent opacity-0 transition-opacity duration-300"
      />
    </>
  );
}
