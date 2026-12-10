"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { useFinePointer, useReducedMotion } from "@/lib/useReducedMotion";

/**
 * Dot follows the mouse exactly; the ring trails behind and grows over links and the character.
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
    const pos = { x: -100, y: -100 };
    const ringPos = { x: -100, y: -100 };
    let hovering = false;
    let visible = false;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!visible) {
        visible = true;
        ringPos.x = pos.x;
        ringPos.y = pos.y;
        dot.current!.style.opacity = ring.current!.style.opacity = "1";
      }
      const t = e.target as Element | null;
      hovering = !!t?.closest?.("a, button, [data-cursor='hover']");
    };
    const onLeave = () => {
      visible = false;
      dot.current!.style.opacity = ring.current!.style.opacity = "0";
    };
    const loop = () => {
      ringPos.x += (pos.x - ringPos.x) * 0.18;
      ringPos.y += (pos.y - ringPos.y) * 0.18;
      const big = hovering || useStore.getState().hoverCharacter;
      dot.current!.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      ring.current!.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%)`;
      ring.current!.style.scale = big ? "1.8" : "1";
      ring.current!.dataset.big = String(big);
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
        className="pointer-events-none fixed top-0 left-0 z-[80] size-9 rounded-full border border-accent/70 opacity-0 data-[big=true]:bg-accent/10"
        style={{ transition: "opacity .3s, background-color .3s, scale .3s" }}
      />
      <div
        ref={dot}
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-[80] size-1.5 rounded-full bg-accent opacity-0 transition-opacity duration-300"
      />
    </>
  );
}
