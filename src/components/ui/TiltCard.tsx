"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * Tilts toward the mouse in 3D and shows a soft accent glare under the cursor.
 * Writes styles directly (no React state), so moving the mouse never re-renders.
 */
export function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const node = el.current;
    if (!node || reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = node.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        node.style.transition = "transform 0.1s ease-out";
        node.style.transform = `perspective(1000px) rotateX(${-py * 6}deg) rotateY(${px * 8}deg) translateZ(0)`;
        node.style.setProperty("--gx", `${(px + 0.5) * 100}%`);
        node.style.setProperty("--gy", `${(py + 0.5) * 100}%`);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      node.style.transition = "transform 0.6s cubic-bezier(.2,.8,.2,1)";
      node.style.transform = "";
    };
    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced]);

  return (
    <div ref={el} className={`group/tilt relative h-full will-change-transform ${className}`}>
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100"
        style={{
          background:
            "radial-gradient(500px circle at var(--gx, 50%) var(--gy, 50%), rgb(200 255 60 / 0.09), transparent 45%)",
        }}
      />
    </div>
  );
}
