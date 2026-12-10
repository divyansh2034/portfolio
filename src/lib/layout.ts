import type { SectionId } from "./store";

/** Camera setup shared by the camera rig and the placement math below. */
export const CAM = { fov: 30, dist: 7.5, lookY: 1.25 };

/** Character is ~2.5 units tall; this is the distance from its feet to its middle. */
export const CHAR_MID = 1.25;

export type Pose = "idle" | "phone";

export type Placement = {
  /** Root position in world units, and uniform scale. */
  x: number;
  y: number;
  scale: number;
  /** Body turn (radians) so the character faces the section's content. */
  yaw: number;
  pose: Pose;
  visible: boolean;
  /** Small per-section camera moves. Kept small so the placement math stays accurate. */
  camZ: number;
  camY: number;
};

const CONTAINER_PX = 1152; // Tailwind max-w-6xl
const PAD_PX = 24; // px-6
const MOBILE_PX = 768; // Tailwind md breakpoint

/** Sections where the character steps out of view so the content gets the whole screen. */
export const HIDDEN_SECTIONS = new Set<SectionId>(["work", "projects", "skills"]);

/**
 * Converts "stand at this % of the page container" into world coordinates, so the
 * character lines up with the HTML layout (e.g. the empty right column in the hero).
 */
export function placementFor(section: SectionId, w: number, h: number): Placement {
  const halfH = Math.tan(((CAM.fov / 2) * Math.PI) / 180) * CAM.dist;
  const halfW = halfH * (w / h);
  const container = Math.min(w, CONTAINER_PX) - PAD_PX * 2;
  const left = (w - container) / 2;
  const toWorldX = (fraction: number) => (((left + container * fraction) / w) * 2 - 1) * halfW;
  // y so that the character's middle sits `ndcY` up from screen center (-1..1)
  const toWorldY = (ndcY: number, scale: number) => CAM.lookY + ndcY * halfH - CHAR_MID * scale;

  const hidden = (x = 0): Placement => ({
    x,
    y: CAM.lookY - halfH * 2 - 3,
    scale: 0.9,
    yaw: 0,
    pose: "idle",
    visible: false,
    camZ: CAM.dist,
    camY: CAM.lookY,
  });

  if (w < MOBILE_PX) {
    if (section !== "hero") return hidden();
    // Phones: stand in the top part of the hero, above the text.
    const scale = Math.min(0.62, (halfW * 2) / 3.2);
    return { x: 0, y: toWorldY(0.42, scale), scale, yaw: 0, pose: "idle", visible: true, camZ: CAM.dist, camY: CAM.lookY };
  }

  const base = { visible: true, camZ: CAM.dist, camY: CAM.lookY, pose: "idle" as Pose };
  switch (section) {
    case "hero":
      return { ...base, x: toWorldX(0.75), y: toWorldY(-0.02, 1), scale: 1, yaw: 0 };
    case "about": // text is on the left 60%
      return { ...base, x: toWorldX(0.82), y: toWorldY(-0.05, 0.85), scale: 0.85, yaw: -0.35, camZ: CAM.dist - 0.3, camY: CAM.lookY + 0.15 };
    case "experience": // text is on the right 60%; character checks its phone
      return { ...base, x: toWorldX(0.18), y: toWorldY(-0.08, 0.85), scale: 0.85, yaw: 0.3, pose: "phone", camY: CAM.lookY - 0.15 };
    case "contact": // heading is on the left; wave goodbye on the right
      return { ...base, x: toWorldX(0.84), y: toWorldY(-0.05, 0.9), scale: 0.9, yaw: -0.2 };
    default:
      return hidden(toWorldX(0.8));
  }
}

/** Where the character's head is on screen (-1..1), so it can aim its eyes at the cursor. */
export function screenPosOf(p: Placement, w: number, h: number) {
  const halfH = Math.tan(((CAM.fov / 2) * Math.PI) / 180) * CAM.dist;
  const halfW = halfH * (w / h);
  const headY = p.y + 2.1 * p.scale;
  return { x: p.x / halfW, y: (headY - CAM.lookY) / halfH, halfW, halfH };
}
