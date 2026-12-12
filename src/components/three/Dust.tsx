"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const COUNT = 420;
const SPREAD = { x: 12, y: 4.5, z: 11 }; // box around the figure, in world units

/** Small seeded random generator (mulberry32): same specks every load, and keeps render pure. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Specks of light drifting slowly upwards around the figure. They give the empty space depth:
 * near ones move faster across the screen than far ones as the camera travels.
 *
 * Why a shader and not updating positions in JS: the drift is computed on the GPU from time,
 * so the CPU does nothing per frame except set one number.
 */
export function Dust({ color }: { color: string }) {
  const { geometry, material } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const seed = new Float32Array(COUNT);
    const random = seeded(7);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (random() - 0.5) * SPREAD.x;
      pos[i * 3 + 1] = random() * SPREAD.y;
      pos[i * 3 + 2] = (random() - 0.6) * SPREAD.z;
      seed[i] = random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));

    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uTime: { value: 0 },
        uPixel: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime, uPixel;
        attribute float aSeed;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * (0.05 + aSeed * 0.08), ${SPREAD.y.toFixed(1)});
          p.x += sin(uTime * 0.3 + aSeed * 40.0) * 0.15;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (2.5 + aSeed * 4.5) * uPixel * (3.0 / -mv.z);
          // Fade in at the bottom, out at the top, and twinkle.
          float y = p.y / ${SPREAD.y.toFixed(1)};
          vAlpha = smoothstep(0.0, 0.15, y) * (1.0 - smoothstep(0.7, 1.0, y))
                 * (0.35 + 0.65 * abs(sin(uTime * (0.6 + aSeed) + aSeed * 20.0)));
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = (1.0 - smoothstep(0.1, 0.5, d)) * vAlpha * 0.9;
          gl_FragColor = vec4(uColor, a);
        }`,
    });
    return { geometry, material };
  }, [color]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  // Per-frame writes go through the ref (the render loop's own object), not the memoized value.
  // Adds up frame times instead of using R3F's clock, which resets to 0 when rendering resumes
  // after a pause (the specks would jump).
  const ref = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.material.uniforms.uTime.value += Math.min(dt, 1 / 20);
  });

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}
