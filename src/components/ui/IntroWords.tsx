import { profile } from "@/data/profile";

/**
 * Giant outlined words (30K+, Kalman, 92%) that drift across the screen *behind* the 3D figure,
 * one per intro chapter. ScrollReveal fades them in and slides them, tied to the scroll.
 *
 * Why a separate fixed layer and not inside the hero: the hero lives in <main>, which sits above
 * the 3D canvas. To be behind the figure, this layer has to come before the canvas in the page,
 * at the same z-index (same z-index = later in the page paints on top).
 * Decorative only: the same facts are in the highlight cards, so screen readers skip this.
 */
export function IntroWords() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden motion-reduce:hidden">
      {profile.highlights.map((h) => (
        <p
          key={h.big}
          data-intro-word
          className="invisible absolute inset-x-0 top-[17%] text-center font-display text-[30vw] leading-none font-semibold tracking-tighter whitespace-nowrap text-transparent uppercase opacity-0 [-webkit-text-stroke:1px_rgb(200_255_60/0.45)] md:top-1/2 md:-translate-y-1/2 md:text-[24vw] md:[-webkit-text-stroke:1.5px_rgb(200_255_60/0.45)]"
        >
          {h.big}
        </p>
      ))}
    </div>
  );
}
