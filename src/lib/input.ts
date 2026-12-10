/**
 * Where the character should look, as a plain mutable object.
 * Written by event listeners, read inside the render loop. No React state on purpose:
 * mouse moves fire up to 120x/second and must not trigger re-renders.
 */
export const input = {
  /** -1..1, left→right and bottom→top, like WebGL normalized device coordinates. */
  x: 0,
  y: 0,
  /** performance.now() of the last real user movement (mouse or tilt). */
  lastMove: 0,
  /** "pointer" on desktop, "gyro" when the phone's tilt drives it, "auto" when nothing does. */
  source: "auto" as "pointer" | "gyro" | "auto",
};

const clamp = (v: number, min = -1, max = 1) => Math.min(max, Math.max(min, v));

export function startPointerInput() {
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return; // on phones, tilt (or auto motion) drives the look
    input.x = (e.clientX / window.innerWidth) * 2 - 1;
    input.y = -((e.clientY / window.innerHeight) * 2 - 1);
    input.lastMove = performance.now();
    input.source = "pointer";
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  return () => window.removeEventListener("pointermove", onMove);
}

type IOSOrientation = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/** iOS only lets a page read tilt after the user taps a button and grants permission. */
export function gyroNeedsPermission() {
  return (
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof (DeviceOrientationEvent as IOSOrientation).requestPermission === "function"
  );
}

export async function requestGyroPermission() {
  const res = await (DeviceOrientationEvent as IOSOrientation).requestPermission!();
  return res === "granted";
}

/** Starts listening to tilt. Calls onFirstReading once real data arrives. */
export function startGyroInput(onFirstReading: () => void) {
  let got = false;
  let base: { beta: number; gamma: number } | null = null; // how the user naturally holds the phone
  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.beta == null || e.gamma == null) return;
    if (!base) base = { beta: e.beta, gamma: e.gamma };
    input.x = clamp((e.gamma - base.gamma) / 25);
    input.y = clamp(-(e.beta - base.beta) / 25);
    input.lastMove = performance.now();
    input.source = "gyro";
    if (!got) {
      got = true;
      onFirstReading();
    }
  };
  window.addEventListener("deviceorientation", onOrient);
  return () => window.removeEventListener("deviceorientation", onOrient);
}
