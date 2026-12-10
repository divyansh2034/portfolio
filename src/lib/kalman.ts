/**
 * A small 2D Kalman filter for the GPS illustration on the site.
 *
 * Model: "constant velocity". Between fixes we predict the next position from the
 * current speed, then blend in the new GPS reading, weighted by how much we trust each.
 * x and y are filtered separately (two 1D filters): with independent noise per axis
 * this gives the same result as one 4x4 filter, with much simpler math.
 *
 * Drift jumps are rejected with a "gate": if a reading is statistically too far from
 * where we predicted (Mahalanobis distance), we ignore it, unless several in a row
 * disagree, which means we really moved and the filter should re-sync.
 */

type Axis = { p: number; v: number; P00: number; P01: number; P10: number; P11: number };

const axis = (p: number): Axis => ({ p, v: 0, P00: 1, P01: 0, P10: 0, P11: 1 });

export class Kalman2D {
  private ax: Axis;
  private ay: Axis;
  private rejectedInARow = 0;

  /**
   * @param q how much the speed can change between fixes (process noise)
   * @param r how noisy each GPS reading is (measurement noise, variance)
   * @param gate chi-square threshold; 13.8 ≈ 99.9% for 2 dimensions
   */
  constructor(
    x0: number,
    y0: number,
    private q: number,
    private r: number,
    private gate = 13.8,
    private maxRejects = 4,
  ) {
    this.ax = axis(x0);
    this.ay = axis(y0);
    this.ax.P00 = this.ay.P00 = r;
  }

  get position() {
    return { x: this.ax.p, y: this.ay.p };
  }

  private predict(a: Axis, dt: number) {
    a.p += a.v * dt;
    // P = F P Fᵀ + Q, written out for the 2x2 case
    const { P00, P01, P10, P11 } = a;
    const q = this.q;
    a.P00 = P00 + dt * (P10 + P01) + dt * dt * P11 + (q * dt ** 4) / 4;
    a.P01 = P01 + dt * P11 + (q * dt ** 3) / 2;
    a.P10 = P10 + dt * P11 + (q * dt ** 3) / 2;
    a.P11 = P11 + q * dt * dt;
  }

  private correct(a: Axis, z: number) {
    const S = a.P00 + this.r;
    const k0 = a.P00 / S;
    const k1 = a.P10 / S;
    const y = z - a.p;
    a.p += k0 * y;
    a.v += k1 * y;
    const { P00, P01, P10, P11 } = a;
    a.P00 = (1 - k0) * P00;
    a.P01 = (1 - k0) * P01;
    a.P10 = P10 - k1 * P00;
    a.P11 = P11 - k1 * P01;
  }

  /** Feed one GPS fix. Returns false if it was rejected as a drift jump. */
  step(zx: number, zy: number, dt = 1): boolean {
    this.predict(this.ax, dt);
    this.predict(this.ay, dt);
    const d2 =
      (zx - this.ax.p) ** 2 / (this.ax.P00 + this.r) + (zy - this.ay.p) ** 2 / (this.ay.P00 + this.r);
    if (d2 > this.gate && this.rejectedInARow < this.maxRejects) {
      this.rejectedInARow++;
      return false;
    }
    this.rejectedInARow = 0;
    this.correct(this.ax, zx);
    this.correct(this.ay, zy);
    return true;
  }
}

/** Tiny seeded random generator, so each loop of the demo is different but reproducible. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rand: () => number) {
  return Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
}

export type Pt = { x: number; y: number };

export const pathLength = (pts: Pt[]) =>
  pts.reduce((sum, p, i) => (i ? sum + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);

/**
 * Builds one demo trip in a 0..1 box: the true route, the noisy GPS readings
 * (with occasional drift jumps), and what the filter outputs.
 */
export function simulateTrip(seed: number, { n = 130, sigma = 0.007, q = 2e-6 } = {}) {
  const rand = rng(seed);
  const phase = rand() * Math.PI * 2;
  const amp = 0.14 + rand() * 0.08;
  const routeAt = (u: number): Pt => ({
    x: 0.07 + u * 0.86,
    y: 0.5 + amp * Math.sin(u * Math.PI * 2.1 + phase) + 0.07 * Math.sin(u * Math.PI * 5.3 + phase * 2),
  });

  // Resample by distance so the "car" moves at a steady speed.
  const dense = Array.from({ length: 800 }, (_, i) => routeAt(i / 799));
  const cum = [0];
  for (let i = 1; i < dense.length; i++)
    cum.push(cum[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y));
  const total = cum[cum.length - 1];
  const route: Pt[] = [];
  for (let k = 0, j = 0; k < n; k++) {
    const target = (k / (n - 1)) * total;
    while (j < cum.length - 2 && cum[j + 1] < target) j++;
    route.push(dense[j]);
  }

  const raw = route.map((p) => {
    const jump = rand() < 0.06;
    const ang = rand() * Math.PI * 2;
    const mag = jump ? 0.07 + rand() * 0.09 : 0;
    return {
      x: p.x + gaussian(rand) * sigma + Math.cos(ang) * mag,
      y: p.y + gaussian(rand) * sigma + Math.sin(ang) * mag,
      jump,
    };
  });

  const kf = new Kalman2D(raw[0].x, raw[0].y, q, sigma * sigma);
  const filtered: Pt[] = [];
  const accepted: boolean[] = [];
  for (const z of raw) {
    accepted.push(kf.step(z.x, z.y));
    filtered.push(kf.position);
  }

  return { route, raw, filtered, accepted };
}
