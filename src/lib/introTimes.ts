/**
 * When each intro chapter (highlight card + its giant word) is on screen, as [appears at, leaves at]
 * intro progress (0 to 1). Timed to the camera shots in lib/choreo.ts.
 *
 * Its own file, not in choreo.ts: choreo imports three.js, and the page's always-loaded code
 * (ScrollReveal, Hero) must not pull three.js into the first download.
 */
export const CARD_TIMES: [number, number][] = [
  [0.14, 0.36],
  [0.5, 0.76],
];
