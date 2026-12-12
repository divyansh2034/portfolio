"use client";

import { useEffect, useImperativeHandle, useMemo, type Ref } from "react";
import * as THREE from "three";

/**
 * A GPS trail on the floor behind the figure, recorded as he walks:
 * - every STEP units walked, a simulated GPS reading lands near his feet: the true path (straight
 *   ahead) plus noise, and now and then a big drift jump;
 * - a real 1D Kalman filter runs on those readings and rejects jumps that are too far from what
 *   it expects (an innovation gate), the same idea as the GPS reimbursement work in Experience.
 *
 * Drawn as: white dots = raw readings, thin grey zig-zag = raw path, red dots = rejected jumps,
 * thick lime line = the filter's estimate. Everything fades out with distance.
 *
 * Positions are stored in "ground" coordinates (z = how far along the walk). The whole trail is
 * shifted back by the walked distance (setWalked), the same way the floor grid slides, so the
 * points never need rewriting as he moves: only when a new reading is added.
 */

export type TrailHandle = { setWalked: (distance: number) => void };

const N = 72; // readings kept
const STEP = 0.25; // world units walked between readings
const NOISE = 0.2; // GPS noise (standard deviation), world units
const JUMP_CHANCE = 0.07;

// Kalman filter tuning: process noise (how much the true position can drift per step) and
// measurement noise (how much we trust one reading).
const Q = 0.0002; // the true path is straight, so it barely drifts: trust the trend, not one reading
const R = NOISE * NOISE;
const GATE = 3; // reject readings more than 3 standard deviations from the prediction

/** Small seeded random generator (mulberry32): same trail every visit, and render stays pure. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fades with distance from the figure (who stands at the world origin).
const FADE_GLSL = /* glsl */ `
  float trailFade(vec3 world) {
    return 1.0 - smoothstep(5.0, 10.5, length(world.xz));
  }`;

// Hides anything beyond the distance walked right now (z in ground coordinates). When you scroll
// back up, he walks backwards and the trail ahead of him un-draws; walking forward again draws the
// same readings back (they are already stored), so a scroll position always shows the same trail.
const AHEAD_GLSL = /* glsl */ `
  uniform float uWalked;
  varying float vGround;`;

function ribbonMaterial(color: string, opacity: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide, // the strip is seen from above and below; winding doesn't matter
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uWalked: { value: 0 } },
    vertexShader: /* glsl */ `
      varying float vFade;
      ${FADE_GLSL}
      ${AHEAD_GLSL}
      void main() {
        vGround = position.z;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vFade = trailFade(world.xyz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vFade;
      ${AHEAD_GLSL}
      void main() {
        if (vGround > uWalked) discard;
        gl_FragColor = vec4(uColor, uOpacity * vFade);
      }`,
  });
}

/** A flat strip (two triangles per segment) on the floor: lines with a real width, unlike GL lines (always 1px). */
function ribbonGeometry() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
  const index: number[] = [];
  for (let i = 0; i < N - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  g.setIndex(index);
  g.setDrawRange(0, 0);
  return g;
}

/** Writes a strip of the given width through the points (x, z), lying at height y. */
function writeRibbon(g: THREE.BufferGeometry, xs: number[], zs: number[], width: number, y: number) {
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  const n = xs.length;
  for (let i = 0; i < n; i++) {
    // Direction along the path here, from the neighbours; the strip's edges sit either side of it.
    const a = Math.max(i - 1, 0);
    const b = Math.min(i + 1, n - 1);
    const dx = xs[b] - xs[a];
    const dz = zs[b] - zs[a];
    const len = Math.hypot(dx, dz) || 1;
    const nx = (-dz / len) * width * 0.5;
    const nz = (dx / len) * width * 0.5;
    arr.set([xs[i] + nx, y, zs[i] + nz, xs[i] - nx, y, zs[i] - nz], i * 6);
  }
  pos.needsUpdate = true;
  g.setDrawRange(0, Math.max(n - 1, 0) * 6);
}

export function Trail({ ref, color }: { ref?: Ref<TrailHandle>; color: string }) {
  const parts = useMemo(() => {
    const group = new THREE.Group();

    const rawLine = new THREE.Mesh(ribbonGeometry(), ribbonMaterial("#9a9aa5", 0.55));
    const kalmanLine = new THREE.Mesh(ribbonGeometry(), ribbonMaterial(color, 0.95));

    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    dotGeo.setAttribute("aBad", new THREE.BufferAttribute(new Float32Array(N), 1));
    dotGeo.setDrawRange(0, 0);
    const dots = new THREE.Points(
      dotGeo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uPixel: { value: Math.min(window.devicePixelRatio, 2) }, uWalked: { value: 0 } },
        vertexShader: /* glsl */ `
          uniform float uPixel;
          attribute float aBad;
          varying float vFade;
          varying float vBad;
          ${FADE_GLSL}
          ${AHEAD_GLSL}
          void main() {
            vGround = position.z;
            vec4 world = modelMatrix * vec4(position, 1.0);
            vFade = trailFade(world.xyz);
            vBad = aBad;
            vec4 mv = viewMatrix * world;
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp((aBad > 0.5 ? 14.0 : 10.0) * uPixel * (2.5 / -mv.z), 2.5, 20.0);
          }`,
        fragmentShader: /* glsl */ `
          varying float vFade;
          varying float vBad;
          ${AHEAD_GLSL}
          void main() {
            if (vGround > uWalked) discard;
            float d = length(gl_PointCoord - 0.5);
            float a = 1.0 - smoothstep(0.35, 0.5, d);
            vec3 col = mix(vec3(0.93), vec3(1.0, 0.37, 0.34), vBad);
            gl_FragColor = vec4(col, a * vFade * 0.9);
          }`,
      }),
    );

    // Floor is at y = 0; the trail sits just above it, in this order (back to front).
    rawLine.renderOrder = 1;
    kalmanLine.renderOrder = 2;
    dots.renderOrder = 3;
    for (const o of [rawLine, kalmanLine, dots]) o.frustumCulled = false;
    group.add(rawLine, kalmanLine, dots);

    const random = seeded(2026);
    const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

    return {
      group,
      rawLine,
      kalmanLine,
      dots,
      random,
      gauss,
      // Readings, oldest first: z along the walk, raw x, filtered x, rejected or not.
      z: [] as number[],
      raw: [] as number[],
      est: [] as number[],
      bad: [] as number[],
      kf: { x: 0, p: 0.05 },
      nextAt: STEP,
    };
  }, [color]);

  useImperativeHandle(
    ref,
    () => ({
      setWalked: (walked: number) => {
        const t = parts;
        t.group.position.z = -walked; // slide the trail back as he walks, like the floor grid
        for (const o of [t.rawLine, t.kalmanLine, t.dots]) (o.material as THREE.ShaderMaterial).uniforms.uWalked.value = walked;
        if (walked < t.nextAt) return; // only new ground adds readings; walking back over old ground doesn't

        // Catch up if he covered several steps in one frame (fast scroll), but never more than the buffer.
        if (walked - t.nextAt > N * STEP) t.nextAt = walked - N * STEP;
        while (t.nextAt <= walked) {
          const jump = t.random() < JUMP_CHANCE;
          const reading = jump ? (t.random() < 0.5 ? -1 : 1) * (0.9 + t.random() * 0.6) : t.gauss() * NOISE;

          // Kalman filter, 1D: predict (uncertainty grows), then correct towards the reading,
          // unless the reading is too far from the prediction to be believable.
          const kf = t.kf;
          kf.p += Q;
          const s = kf.p + R;
          const innovation = reading - kf.x;
          const rejected = Math.abs(innovation) > GATE * Math.sqrt(s);
          if (!rejected) {
            const k = kf.p / s;
            kf.x += k * innovation;
            kf.p *= 1 - k;
          }

          t.z.push(t.nextAt);
          t.raw.push(reading);
          t.est.push(kf.x);
          t.bad.push(rejected ? 1 : 0);
          if (t.z.length > N) {
            t.z.shift();
            t.raw.shift();
            t.est.shift();
            t.bad.shift();
          }
          t.nextAt += STEP;
        }

        writeRibbon(t.rawLine.geometry, t.raw, t.z, 0.012, 0.004);
        writeRibbon(t.kalmanLine.geometry, t.est, t.z, 0.05, 0.006);
        const dotPos = t.dots.geometry.getAttribute("position") as THREE.BufferAttribute;
        const dotBad = t.dots.geometry.getAttribute("aBad") as THREE.BufferAttribute;
        for (let i = 0; i < t.z.length; i++) {
          dotPos.setXYZ(i, t.raw[i], 0.01, t.z[i]);
          dotBad.setX(i, t.bad[i]);
        }
        dotPos.needsUpdate = dotBad.needsUpdate = true;
        t.dots.geometry.setDrawRange(0, t.z.length);
      },
    }),
    [parts],
  );

  useEffect(
    () => () => {
      for (const o of [parts.rawLine, parts.kalmanLine, parts.dots]) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    },
    [parts],
  );

  return <primitive object={parts.group} />;
}
