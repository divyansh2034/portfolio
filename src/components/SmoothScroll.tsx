"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useStore, type SectionId } from "@/lib/store";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * - Lenis: smooth, inertia-style scrolling (off when the OS asks for reduced motion).
 * - ScrollTrigger: tells the 3D scene which section is in view, and fades content in.
 * Renders nothing.
 */
export function SmoothScroll() {
  const reduced = useReducedMotion();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    let lenis: Lenis | null = null;
    let tick: ((time: number) => void) | null = null;
    if (!reduced) {
      // Lenis is driven by GSAP's clock, so scroll position and animations stay in sync.
      lenis = new Lenis({ autoRaf: false, anchors: { offset: -16 } });
      lenis.on("scroll", ScrollTrigger.update);
      tick = (time) => lenis!.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      // Active section = the one crossing the middle of the screen.
      gsap.utils.toArray<HTMLElement>("[data-section]").forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (self) => {
            if (self.isActive) useStore.getState().setSection(el.dataset.section as SectionId);
          },
        });
      });

      if (!reduced) {
        // Only hide things below the fold, after hydration, so the first paint is untouched.
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.from(el, {
            y: 40,
            opacity: 0,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
        });
      }
    });

    return () => {
      ctx.revert();
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
    };
  }, [reduced]);

  return null;
}
