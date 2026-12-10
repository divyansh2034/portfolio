"use client";

import { useEffect, useRef } from "react";
import type { SkillGroup } from "@/data/profile";
import { useReducedMotion } from "@/lib/useReducedMotion";

const RADIUS = 140; // px: how far away a tag starts feeling the cursor
const PULL = 0.22; // how far it moves toward the cursor (fraction of the distance)

/** Skill tags that lean toward the cursor when it comes near, like magnets. */
export function MagneticTags({ groups }: { groups: readonly SkillGroup[] }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const node = root.current;
    if (!node || reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const tags = Array.from(node.querySelectorAll<HTMLElement>("[data-tag]"));
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        for (const tag of tags) {
          // Measure without our own transform, so tags don't chase their moved position.
          const r = tag.getBoundingClientRect();
          const cx = r.left + r.width / 2 - (Number(tag.dataset.tx) || 0);
          const cy = r.top + r.height / 2 - (Number(tag.dataset.ty) || 0);
          const dx = e.clientX - cx;
          const dy = e.clientY - cy;
          const d = Math.hypot(dx, dy);
          const f = d < RADIUS ? 1 - d / RADIUS : 0;
          const tx = dx * PULL * f;
          const ty = dy * PULL * f;
          tag.dataset.tx = String(tx);
          tag.dataset.ty = String(ty);
          tag.dataset.near = String(f > 0.45);
          tag.style.transform = f ? `translate3d(${tx}px, ${ty}px, 0) scale(${1 + f * 0.08})` : "";
        }
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      for (const tag of tags) {
        tag.style.transform = "";
        tag.dataset.tx = tag.dataset.ty = "0";
        tag.dataset.near = "false";
      }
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
    <div ref={root} className="grid gap-10 md:grid-cols-2">
      {groups.map((g) => (
        <div key={g.name} data-reveal>
          <h3 className="mb-4 font-display text-xs uppercase tracking-[0.2em] text-muted">{g.name}</h3>
          <ul className="flex flex-wrap gap-2.5">
            {g.items.map((s) => (
              <li
                key={s}
                data-tag
                className="rounded-full border border-line bg-surface/70 px-4 py-2 text-sm text-fg transition-[transform,border-color,color] duration-300 ease-out data-[near=true]:border-accent data-[near=true]:text-accent"
              >
                {s}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
