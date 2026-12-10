"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * Scroll animations (GSAP ScrollTrigger): content fading up into view, and the hero intro timeline. Renders nothing.
 *
 * Scrolling itself is the browser's native scrolling. A smooth-scroll library (Lenis) was
 * removed on purpose: it interpolates the scroll position, which felt laggy on trackpads.
 */
export function ScrollReveal() {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      // Only hides things below the fold, after hydration, so the first paint is untouched.
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      // The pinned 3D intro: the title leaves, then each highlight card floats in and out.
      // Scrubbed = tied to the scroll position over the whole hero, like the 3D camera path.
      // autoAlpha also sets visibility, so hidden buttons can't be clicked or tabbed to.
      const tl = gsap.timeline({
        defaults: { ease: "power2.out" },
        scrollTrigger: { trigger: "[data-section='hero']", start: "top top", end: "bottom bottom", scrub: 0.4 },
      });
      tl.to("[data-intro='hint']", { autoAlpha: 0, duration: 0.05 }, 0.02);
      tl.to("[data-intro='title']", { autoAlpha: 0, y: -70, duration: 0.07, ease: "power2.in" }, 0.04);
      // [appears at, leaves at] for each card, timed to the camera shots in lib/choreo.ts
      const CARD_TIMES = [[0.12, 0.28], [0.33, 0.47], [0.53, 0.64]];
      gsap.utils.toArray<HTMLElement>("[data-intro-card]").forEach((card, i) => {
        const [inAt, outAt] = CARD_TIMES[i] ?? CARD_TIMES[CARD_TIMES.length - 1];
        tl.fromTo(card, { autoAlpha: 0, y: 50, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.04 }, inAt);
        tl.to(card, { autoAlpha: 0, y: -50, duration: 0.04, ease: "power2.in" }, outAt);
      });
      tl.set({}, {}, 1); // timeline length = 1, so positions above read as intro progress
    });
    return () => ctx.revert();
  }, [reduced]);

  return null;
}
