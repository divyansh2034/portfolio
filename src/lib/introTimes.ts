/**
 * When each intro chapter (highlight card + its giant word) is on screen, as [appears at, leaves at]
 * intro progress (0 to 1). Timed to the camera shots in lib/choreo.ts.
 *
 * Its own file, not in choreo.ts: choreo imports three.js, and the page's always-loaded code
 * (ScrollReveal, Hero) must not pull three.js into the first download.
 */
export const CARD_TIMES: [number, number][] = [
  [0.12, 0.28],
  [0.33, 0.47],
  [0.62, 0.84], // Kalman: later and longer, over the shots where the GPS trail on the floor is in view
];
