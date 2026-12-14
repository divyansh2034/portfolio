"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { CARD_TIMES } from "@/lib/introTimes";
import { useStore } from "@/lib/store";

/**
 * Scroll animations (GSAP ScrollTrigger): content fading up into view, and the hero intro timeline. Renders nothing.
 *
 * Scrolling itself is the browser's native scrolling. A smooth-scroll library (Lenis) was
 * removed on purpose: it interpolates the scroll position, which felt laggy on trackpads.
 */
export function ScrollReveal() {
  const reduced = useReducedMotion();
  // No GPU: static hero, so no pinned intro timeline (see app/layout.tsx). Re-runs if WebGL fails late.
  const no3d = useStore((s) => s.no3d);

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

      if (no3d || document.documentElement.classList.contains("no-3d")) return;

      // The pinned 3D intro: the title leaves, then each highlight card floats in and out.
      // Scrubbed = tied to the scroll position over the whole hero, like the 3D camera path.
      // autoAlpha also sets visibility, so hidden buttons can't be clicked or tabbed to.
      const tl = gsap.timeline({
        defaults: { ease: "power2.out" },
        scrollTrigger: { trigger: "[data-section='hero']", start: "top top", end: "bottom bottom", scrub: 0.4 },
      });
      tl.to("[data-intro='hint']", { autoAlpha: 0, duration: 0.05 }, 0.02);
      tl.to("[data-intro='title']", { autoAlpha: 0, y: -70, duration: 0.07, ease: "power2.in" }, 0.04);
      tl.fromTo("[data-intro='progress']", { scaleY: 0 }, { scaleY: 1, ease: "none", duration: 1 }, 0);
      tl.to("[data-intro='skip']", { autoAlpha: 0, duration: 0.04 }, 0.86);
      // Key for the GPS trail on the floor: from the Kalman chapter (the last one) until the scene fades out.
      tl.fromTo("[data-intro='legend']", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, CARD_TIMES[2][0]);
      tl.to("[data-intro='legend']", { autoAlpha: 0, duration: 0.03 }, 0.95);
      gsap.utils.toArray<HTMLElement>("[data-intro-card]").forEach((card, i) => {
        const [inAt, outAt] = CARD_TIMES[i] ?? CARD_TIMES[CARD_TIMES.length - 1];
        tl.fromTo(card, { autoAlpha: 0, y: 50, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.04 }, inAt);
        tl.to(card, { autoAlpha: 0, y: -50, duration: 0.04, ease: "power2.in" }, outAt);
      });
      // The giant word behind the figure: fades in a little before its card and slides right to left
      // the whole time it's up, so it moves against the camera and feels like it's in the scene.
      gsap.utils.toArray<HTMLElement>("[data-intro-word]").forEach((word, i) => {
        const [inAt, outAt] = CARD_TIMES[i] ?? CARD_TIMES[CARD_TIMES.length - 1];
        const from = inAt - 0.04;
        const to = outAt + 0.05;
        tl.fromTo(word, { xPercent: 18 }, { xPercent: -18, ease: "none", duration: to - from }, from);
        tl.fromTo(word, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, from);
        tl.to(word, { autoAlpha: 0, duration: 0.05, ease: "power2.in" }, to - 0.05);
      });
      tl.set({}, {}, 1); // timeline length = 1, so positions above read as intro progress
    });
    return () => ctx.revert();
  }, [reduced, no3d]);

  return null;
}
