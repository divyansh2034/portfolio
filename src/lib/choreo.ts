/**
 * Scroll choreography for the 3D intro.
 *
 * The hero section is several screens tall and its content is pinned (CSS `position: sticky`).
 * Scrolling through it moves a progress value from 0 to 1, and the camera follows a fixed path
 * keyed to that value. Because it's tied to the scroll position (not a timer), the scene only
 * moves while you scroll and scrolling back plays it backwards.
 */
import * as THREE from "three";

export const MOBILE_PX = 768; // Tailwind md breakpoint

/** Hero section bounds in page pixels. Measured on load and on resize. */
export const intro = { top: 0, end: 1, bottom: 1 };

export function measureIntro() {
  const el = document.querySelector<HTMLElement>("[data-section='hero']");
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY;
  intro.top = top;
  intro.end = Math.max(1, el.offsetHeight - window.innerHeight); // scroll distance while pinned
  intro.bottom = top + el.offsetHeight;
}

/** 0 at the top of the page, 1 when the pinned intro is over. */
export function introProgress(scrollY: number) {
  return THREE.MathUtils.clamp((scrollY - intro.top) / intro.end, 0, 1);
}

/** Past the intro, the 3D is out of view and can stop rendering. */
export const pastIntro = (scrollY: number) => scrollY > intro.bottom;

type Shot = { at: number; pos: [number, number, number]; look: [number, number, number]; fov: number };

/**
 * Camera keyframes. The figure stands at the origin, 1.8 units tall, facing +z (towards the start camera).
 * `look` is where the camera points; aiming left of the figure puts the figure on the right of the screen.
 */
const DESKTOP: Shot[] = [
  { at: 0, pos: [0.15, 0.25, 2.7], look: [-0.62, 1.2, 0], fov: 46 }, // low angle, looking up at him; name on the left
  { at: 0.18, pos: [-0.7, 1.65, 1.3], look: [0.35, 1.55, 0.1], fov: 34 }, // close-up of his face
  { at: 0.38, pos: [-2.4, 1.3, 0.6], look: [0.5, 1.1, 0.7], fov: 40 }, // his right side
  { at: 0.58, pos: [0.5, 1.7, -2.4], look: [0.6, 1.0, 1.5], fov: 42 }, // over his shoulder, as he walks into the grid
  { at: 0.68, pos: [2.6, 1.3, 0.8], look: [-0.3, 1.1, 0], fov: 40 }, // his left side: a full circle around him
  { at: 0.8, pos: [0.9, 1.15, 3.6], look: [-0.15, 1.0, 0], fov: 38 }, // in front, as he walks towards you
  { at: 1, pos: [0, 4.6, 5.2], look: [0, 0.4, 0], fov: 38 }, // rises up and away as the page takes over
];

/** Phones: same tour, framed for a tall screen with the figure in the top part and cards underneath. */
const MOBILE: Shot[] = [
  { at: 0, pos: [0.1, 0.15, 4.4], look: [0, 0.3, 0], fov: 52 }, // whole figure above the name
  { at: 0.18, pos: [-0.8, 1.6, 2.1], look: [0, 1.3, 0], fov: 46 },
  { at: 0.38, pos: [-3.0, 1.3, 0.6], look: [0, 0.7, 0], fov: 50 },
  { at: 0.58, pos: [0.4, 1.8, -3.2], look: [0, 0.7, 0], fov: 50 },
  { at: 0.68, pos: [3.0, 1.2, 0.8], look: [0, 0.7, 0], fov: 50 },
  { at: 0.8, pos: [0.6, 1.1, 4.4], look: [0, 0.6, 0], fov: 48 },
  { at: 1, pos: [0, 5, 6], look: [0, 0.1, 0], fov: 46 },
];

const curve = (shots: Shot[], key: "pos" | "look") =>
  new THREE.CatmullRomCurve3(shots.map((s) => new THREE.Vector3(...s[key])), false, "centripetal");

const paths = {
  desktop: { pos: curve(DESKTOP, "pos"), look: curve(DESKTOP, "look"), shots: DESKTOP },
  mobile: { pos: curve(MOBILE, "pos"), look: curve(MOBILE, "look"), shots: MOBILE },
};

/** Eases each leg of the path so the camera settles on every keyframe instead of gliding through it. */
function legEase(p: number, shots: Shot[]) {
  const n = shots.length - 1;
  for (let i = 0; i < n; i++) {
    const a = shots[i].at;
    const b = shots[i + 1].at;
    if (p <= b || i === n - 1) {
      const t = THREE.MathUtils.clamp((p - a) / (b - a), 0, 1);
      const eased = t * t * (3 - 2 * t);
      return { u: (i + eased) / n, fov: THREE.MathUtils.lerp(shots[i].fov, shots[i + 1].fov, eased) };
    }
  }
  return { u: 1, fov: shots[n].fov };
}

/** Camera position, aim point and field of view for a given intro progress. */
export function cameraAt(p: number, mobile: boolean, pos: THREE.Vector3, look: THREE.Vector3) {
  const path = mobile ? paths.mobile : paths.desktop;
  const { u, fov } = legEase(p, path.shots);
  path.pos.getPoint(u, pos);
  path.look.getPoint(u, look);
  return fov;
}
