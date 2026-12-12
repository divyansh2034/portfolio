import * as THREE from "three";

/**
 * "Contour line" look for the figure: a dark body wrapped in thin lime rings, glowing at the edges.
 *
 * The rings are measured on the model's rest pose (the `position` attribute, before skinning),
 * so they stay painted on the body while it animates instead of sliding through it.
 * In the rest pose the arms point sideways, so the arms use distance from the body instead of
 * height: that turns their stripes into rings too.
 *
 * Why a custom shader and not a texture: lines drawn per pixel stay razor-thin at any zoom
 * (the camera gets very close), and cost no download.
 */
export function makeLineMaterial(geometry: THREE.BufferGeometry, color: string, fill: string) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const size = box.getSize(new THREE.Vector3());
  const centerX = (box.min.x + box.max.x) / 2;

  return new THREE.ShaderMaterial({
    uniforms: {
      uLine: { value: new THREE.Color(color) },
      uFill: { value: new THREE.Color(fill) },
      uDensity: { value: 64 / size.y }, // ~64 rings from head to toe
      uMinY: { value: box.min.y },
      uHeight: { value: size.y },
      uCenterX: { value: centerX },
      uArmX: { value: (size.x / 2) * 0.24 }, // where the shoulder ends and the arm begins
      uArmY: { value: box.min.y + size.y * 0.69 }, // arms are above this height in the rest pose
      uTime: { value: 0 },
      uScan: { value: 1 },
      // Only the body between these two heights (0 = feet, 1 = top of head) is drawn.
      // Animating them builds the figure up from the feet, and later dissolves it from the feet up.
      uReveal: { value: 1.2 },
      uDissolve: { value: 0 },
    },
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      varying vec3 vRest;
      varying vec3 vNormal2;
      varying vec3 vView;
      void main() {
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vRest = position;
        vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
        vNormal2 = normalize(normalMatrix * objectNormal);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uLine;
      uniform vec3 uFill;
      uniform float uDensity, uMinY, uHeight, uCenterX, uArmX, uArmY, uTime, uScan, uReveal, uDissolve;
      varying vec3 vRest;
      varying vec3 vNormal2;
      varying vec3 vView;

      // Anti-aliased line every 1 unit of v, about 1.5px wide whatever the distance.
      float contour(float v) {
        float d = fwidth(v);
        float f = abs(fract(v - 0.5) - 0.5);
        return 1.0 - smoothstep(d * 0.5, d * 1.5, f);
      }

      void main() {
        float h = (vRest.y - uMinY) / uHeight;
        if (h > uReveal || h < uDissolve) discard;

        float side = abs(vRest.x - uCenterX);
        float arm = smoothstep(uArmX * 0.9, uArmX * 1.1, side) * step(uArmY, vRest.y);
        // Blend the two line patterns, not their coordinates: mixing coordinates squeezes
        // dozens of lines into the shoulder and turns it solid.
        float line = mix(contour(vRest.y * uDensity), contour(side * uDensity), arm);

        float facing = abs(dot(normalize(vNormal2), normalize(vView)));
        float rim = pow(1.0 - facing, 2.2);

        // A soft band of light that slowly travels up the body.
        float scan = (1.0 - smoothstep(0.0, 0.07, abs(fract(h * 0.6 - uTime * 0.08) - 0.5))) * uScan;

        vec3 col = uFill + uLine * (line * (0.55 + 0.45 * rim) + rim * 0.35 + scan * (0.08 + 0.5 * line));

        // Hot, nearly white edge where the body is being drawn in or dissolved away.
        float edge = 1.0 - smoothstep(0.0, 0.035, uReveal - h);
        edge = max(edge, (1.0 - smoothstep(0.0, 0.035, h - uDissolve)) * step(0.001, uDissolve));
        col = mix(col, mix(uLine, vec3(1.0), 0.6), edge);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}
