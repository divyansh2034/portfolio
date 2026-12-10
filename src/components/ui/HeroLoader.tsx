"use client";

import { useStore } from "@/lib/store";

/** Light CSS-only placeholder where the character will appear. Fades out once 3D is ready. */
export function HeroLoader() {
  const ready = useStore((s) => s.sceneReady);
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}
    >
      <div className="relative size-16">
        <span className="absolute inset-0 animate-ping rounded-full border border-accent/40" />
        <span className="absolute inset-4 rounded-full bg-accent/80" />
      </div>
    </div>
  );
}
