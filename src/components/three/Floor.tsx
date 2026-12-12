"use client";

import { useEffect, useImperativeHandle, useMemo, type Ref } from "react";
import * as THREE from "three";

export type FloorHandle = { setOffset: (z: number) => void; setGrow: (radius: number) => void };

/**
 * A grid of thin lines on the ground that fades out with distance, plus a soft glow under the feet.
 * When he walks, the grid slides backwards under him (setOffset), so he looks like he's going somewhere.
 * On load the grid spreads out from his feet with a bright ring at its edge (setGrow).
 */
export function Floor({ color, ref }: { color: string; ref?: Ref<FloorHandle> }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uColor: { value: new THREE.Color(color) }, uOffset: { value: 0 }, uGrow: { value: 99 } },
        vertexShader: /* glsl */ `
          varying vec2 vXZ;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vXZ = world.xz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOffset;
          uniform float uGrow;
          varying vec2 vXZ;
          float grid(vec2 p) {
            vec2 d = fwidth(p);
            vec2 f = abs(fract(p - 0.5) - 0.5) / d;
            return 1.0 - min(min(f.x, f.y), 1.0);
          }
          void main() {
            float r = length(vXZ);
            vec2 p = vec2(vXZ.x, vXZ.y + uOffset) * 2.0; // a line every 0.5 units
            float fade = 1.0 - smoothstep(1.2, 7.0, r);
            float glow = (1.0 - smoothstep(0.0, 0.9, r)) * 0.22;
            float inside = 1.0 - smoothstep(uGrow - 0.6, uGrow, r);
            float ring = (1.0 - smoothstep(0.0, 0.08, abs(r - uGrow))) * fade * step(uGrow, 8.0);
            float a = (grid(p) * 0.28 * fade + glow) * inside + ring * 0.6;
            gl_FragColor = vec4(uColor, a);
          }`,
      }),
    [color],
  );

  useImperativeHandle(
    ref,
    () => ({
      setOffset: (z: number) => (material.uniforms.uOffset.value = z),
      setGrow: (radius: number) => (material.uniforms.uGrow.value = radius),
    }),
    [material],
  );
  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh rotation-x={-Math.PI / 2} material={material}>
      <planeGeometry args={[30, 30]} />
    </mesh>
  );
}
