import * as THREE from "three";

/**
 * Three-step light ramp for the cel-shaded look. NearestFilter keeps hard steps
 * between light and shadow instead of a smooth blend.
 */
function makeGradient() {
  const data = new Uint8Array([125, 125, 125, 255, 195, 195, 195, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export const PALETTE = {
  skin: "#d9a07a",
  hair: "#1d1b24",
  hoodie: "#e9e6de",
  hoodieShade: "#cfcabd",
  pants: "#262a3b",
  shoe: "#f4f4f4",
  sole: "#2c2c34",
  accent: "#c8ff3c",
  eyeWhite: "#ffffff",
  pupil: "#14141c",
  blush: "#ff8a8a",
  phone: "#3a3e54",
} as const;

/** One shared material per color, so each one is only compiled for the GPU once. */
export function makeMaterials() {
  const gradientMap = makeGradient();
  const toon = (color: string) => new THREE.MeshToonMaterial({ color, gradientMap });
  return {
    skin: toon(PALETTE.skin),
    hair: toon(PALETTE.hair),
    hoodie: toon(PALETTE.hoodie),
    hoodieShade: toon(PALETTE.hoodieShade),
    pants: toon(PALETTE.pants),
    shoe: toon(PALETTE.shoe),
    sole: toon(PALETTE.sole),
    accent: toon(PALETTE.accent),
    phone: toon(PALETTE.phone),
    // Eyes and screen ignore lighting so they always read clearly.
    eyeWhite: new THREE.MeshBasicMaterial({ color: PALETTE.eyeWhite }),
    pupil: new THREE.MeshBasicMaterial({ color: PALETTE.pupil }),
    highlight: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    screen: new THREE.MeshBasicMaterial({ color: PALETTE.accent }),
    blush: new THREE.MeshBasicMaterial({ color: PALETTE.blush, transparent: true, opacity: 0.35, depthWrite: false }),
  };
}

export type Materials = ReturnType<typeof makeMaterials>;

/** Soft round shadow under the feet. Cheaper than a real shadow pass. */
export function makeBlobShadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.55)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
