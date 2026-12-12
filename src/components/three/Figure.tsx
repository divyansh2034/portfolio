"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { input } from "@/lib/input";
import { useStore } from "@/lib/store";
import { makeLineMaterial } from "./lineMaterial";
import { Floor, type FloorHandle } from "./Floor";
import { Dust } from "./Dust";
import { Trail, type TrailHandle } from "./Trail";
import { introProgress } from "@/lib/choreo";

/**
 * Body: "Superhero Male" from Universal Base Characters by Quaternius, CC0 1.0.
 * Animations: Universal Animation Library by Quaternius, CC0 1.0. Same skeleton, so the clips
 * were copied onto the body by bone name. Prepared with glTF-Transform (textures dropped,
 * 10 clips kept, meshopt-compressed): 440 KB.
 */
export const MODEL_URL = "/models/figure.glb";
useGLTF.preload(MODEL_URL);

const ACCENT = "#c8ff3c";
const FILL = "#0d0e12";
const HEIGHT = 1.8; // world units

const { damp, clamp, smoothstep } = THREE.MathUtils;

/** Seconds the figure takes to build up from the feet when the scene first appears. */
const REVEAL_DUR = 2.2;
/** Height (0 = feet, 1 = top of head) above which the eyes and brows are drawn. */
const HEAD_H = 0.9;

type Clip =
  | "Idle_Loop"
  | "Idle_Talking_Loop"
  | "Walk_Loop"
  | "Jog_Fwd_Loop"
  | "Sprint_Loop"
  | "Jump_Start"
  | "Jump_Loop"
  | "Jump_Land"
  | "Dance_Loop"
  | "Interact";
type ShotKind = "jump" | "point" | "dance" | "talk";
type Shot = { kind: ShotKind; start: number; dur: number };

const JUMP_SPEED = 1.6; // the jump clips are slow on their own
const SHOT_DUR: Record<ShotKind, number> = { jump: (1.33 + 0.15 + 1.27) / JUMP_SPEED, point: 2, dance: 4, talk: 3 };
const CLICK_CYCLE: ShotKind[] = ["jump", "point"];

type Gait = 0 | 1 | 2 | 3; // idle, walk, jog, sprint
const GAIT_CLIP: Clip[] = ["Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop", "Sprint_Loop"];
/** Scroll speed (page pixels per second) needed to step up to walk, jog, sprint. */
const GAIT_UP = [0, 120, 1100, 2600];
/** Steps back down only below 70% of that speed, so a speed that wobbles around a threshold can't flip-flop. */
const GAIT_DOWN = 0.7;
/** Stays in a gait at least this long (seconds) before changing again. */
const GAIT_HOLD = 0.35;
const LOCOMOTION = new Set<string>(GAIT_CLIP.slice(1));
/**
 * How far he has walked (world units) per pixel scrolled. Walked distance is tied to the scroll
 * *position*, not added up from scroll movement: scrolling back up rewinds it, so he walks
 * backwards and the floor and GPS trail rewind with him. Same scroll position, same picture.
 */
const FLOOR_PER_PX = 0.0035;
/** Distance covered by one loop of each clip (world units). The legs are driven by distance walked, not time. */
const STRIDE = [1, 1.4, 2.2, 3.4];

const UP = new THREE.Vector3(0, 1, 0);

/** Rotates a bone around a world-space axis, on top of whatever the animation set this frame. */
function rotateBoneWorld(bone: THREE.Object3D, axis: THREE.Vector3, angle: number, q: THREE.Quaternion[]) {
  const [parentQ, rot, local] = q;
  bone.parent!.getWorldQuaternion(parentQ);
  rot.setFromAxisAngle(axis, angle);
  // local offset = parent⁻¹ · rotation · parent
  local.copy(parentQ).invert().multiply(rot).multiply(parentQ);
  bone.quaternion.premultiply(local);
}

export function Figure({ reduced }: { reduced: boolean }) {
  const { scene, animations } = useGLTF(MODEL_URL);
  const rootRef = useRef<THREE.Group>(null);
  const floorRef = useRef<FloorHandle>(null);
  const trailRef = useRef<TrailHandle>(null);
  const camera = useThree((s) => s.camera);

  // Swap the model's own materials for the contour-line look.
  const look = useMemo(() => {
    const materials: THREE.Material[] = [];
    const found: { body?: THREE.ShaderMaterial } = {};
    const face: THREE.Object3D[] = [];
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false; // animated skin can leave its rest-pose bounds
      if (mesh.name === "Eyes" || mesh.name === "Eyebrows") face.push(mesh);
      if (mesh.name === "Eyes") mesh.material = new THREE.MeshBasicMaterial({ color: FILL });
      else if (mesh.name === "Eyebrows") mesh.material = new THREE.MeshBasicMaterial({ color: ACCENT });
      else mesh.material = found.body = makeLineMaterial(mesh.geometry, ACCENT, FILL);
      materials.push(mesh.material as THREE.Material);
    });
    const box = new THREE.Box3().setFromObject(scene);
    const raw = box.max.y - box.min.y;
    return { materials, face, uniforms: found.body?.uniforms, scale: HEIGHT / raw, footY: (-box.min.y / raw) * HEIGHT };
  }, [scene]);

  const bones = useMemo(() => {
    const list = ["spine_03", "neck_01", "Head"].map((name) => {
      const bone = scene.getObjectByName(name)!;
      bone.userData.rest ??= bone.quaternion.clone(); // rest pose, saved once (the scene is cached across mounts)
      return bone;
    });
    return { chest: list[0], neck: list[1], head: list[2], list };
  }, [scene]);

  // The look-at below adds rotation on top of the animation every frame. Putting these bones back
  // to their rest pose first means a bone that a clip doesn't animate can't pile up rotation.
  // Registered before useAnimations' own useFrame, so it runs before the mixer update.
  useFrame(() => {
    for (const bone of bones.list) bone.quaternion.copy(bone.userData.rest);
  });

  const { actions } = useAnimations(animations, rootRef);
  // three.js animation actions are mutable objects; reading them through a ref lets the render loop change them.
  const actionsRef = useRef(actions);
  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  // Everything that changes every frame lives in a ref: no React re-renders while animating.
  const st = useRef({
    started: false,
    time: 0, // our own clock, see the render loop
    bornAt: 0,
    lastScroll: 0,
    lastScrollAt: 0,
    scrollVel: 0,
    gait: 0 as Gait,
    gaitSince: 0,
    floor: 0,
    phase: 0, // where the legs are in the stride (loops), from distance walked
    lookYaw: 0,
    lookPitch: 0,
    current: null as THREE.AnimationAction | null,
    currentName: "" as Clip | "",
    shot: null as Shot | null,
    lastShotEnd: 0,
    cooldown: 5000,
    clicks: 0,
    pendingClick: false,
    q: [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()],
    v: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    ray: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
  });

  // Shader settings the render loop updates every frame (time, scan on/off).
  const uniformsRef = useRef(look.uniforms);
  const faceRef = useRef(look.face);
  useEffect(() => {
    uniformsRef.current = look.uniforms;
    faceRef.current = look.face;
  }, [look]);

  useEffect(() => {
    const id = requestAnimationFrame(() => useStore.getState().set({ sceneReady: true }));
    return () => {
      cancelAnimationFrame(id);
      look.materials.forEach((m) => m.dispose());
    };
  }, [look]);

  useFrame((_, rawDt) => {
    const fadeTo = (name: Clip, once: boolean, fade = 0.3, timeScale = 1) => {
      const s = st.current;
      if (s.currentName === name) return;
      const next = actionsRef.current[name];
      if (!next) return;
      next.reset();
      next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
      next.clampWhenFinished = once;
      // Walk, jog and sprint don't play by the clock: their frame is set from distance walked (below).
      next.timeScale = LOCOMOTION.has(name) ? 0 : timeScale;
      next.fadeIn(fade).play();
      s.current?.fadeOut(fade);
      s.current = next;
      s.currentName = name;
    };
    const startShot = (kind: ShotKind, t: number) => {
      st.current.shot = { kind, start: t, dur: SHOT_DUR[kind] };
    };

    const s = st.current;
    const dt = Math.min(rawDt, 1 / 20);
    // Our own clock, not state.clock: R3F resets its clock to 0 whenever rendering pauses and
    // resumes (we pause past the intro). Timestamps saved before the pause (gait change, gesture
    // start) would then be "in the future", and he'd keep walking after you stop scrolling.
    // This one only adds up frame times, so it never goes backwards (and freezes while paused).
    s.time += dt;
    const t = s.time;
    const now = performance.now();

    if (!s.started) {
      s.started = true;
      s.bornAt = t;
      s.lastScroll = window.scrollY;
      s.floor = reduced ? 0 : Math.max(window.scrollY, 0) * FLOOR_PER_PX; // loaded mid-page: start there, no walk-in
      fadeTo("Idle_Loop", false, 0);
    }

    // --- 1. Scrolling makes him move: the faster you scroll, the faster his gait.
    const scrollY = window.scrollY;
    const dy = scrollY - s.lastScroll;
    s.lastScroll = scrollY;
    if (dy !== 0) s.lastScrollAt = now;
    // Scroll events don't land on every frame (most frames see no change), so the raw speed jumps
    // between 0 and a spike. Averaging it over ~0.2 s gives a steady speed to pick the gait from.
    s.scrollVel = damp(s.scrollVel, Math.abs(dy) / dt, 5, dt);
    const speed = reduced ? 0 : s.scrollVel;
    if (t - s.gaitSince > GAIT_HOLD) {
      let g = s.gait;
      while (g < 3 && speed > GAIT_UP[g + 1]) g++;
      while (g > 0 && speed < GAIT_UP[g] * GAIT_DOWN) g--;
      if (g !== s.gait) {
        s.gait = g as Gait;
        s.gaitSince = t;
      }
    }
    const moving = s.gait > 0;
    // Walked distance follows the scroll position, smoothed like the camera so wheel steps glide.
    const walkedBefore = s.floor;
    if (!reduced) s.floor = damp(s.floor, Math.max(scrollY, 0) * FLOOR_PER_PX, 7, dt);
    // Legs: one stride per STRIDE units walked, the same phase for walk/jog/sprint so switching
    // gait doesn't jump. Walking back (scrolling up) runs the stride backwards; stopping holds it.
    s.phase += (s.floor - walkedBefore) / STRIDE[Math.max(s.gait, 1)];
    for (const name of LOCOMOTION) {
      const action = actionsRef.current[name];
      if (action) action.time = (((s.phase % 1) + 1) % 1) * action.getClip().duration;
    }
    floorRef.current?.setOffset(s.floor);
    trailRef.current?.setWalked(s.floor); // drops a GPS reading every few steps

    // --- 2. Reactions: clicks and idle fidgets
    let shot = s.shot;
    if (shot && t - shot.start >= shot.dur) {
      s.shot = shot = null;
      s.lastShotEnd = now;
      s.cooldown = 8000 + Math.random() * 4000;
    }
    if (shot && moving && shot.kind !== "jump") s.shot = shot = null; // scrolling interrupts a gesture
    if (s.pendingClick) {
      s.pendingClick = false;
      if (!shot || shot.kind === "dance" || shot.kind === "talk") {
        startShot(reduced ? "point" : CLICK_CYCLE[s.clicks++ % CLICK_CYCLE.length], t);
        shot = s.shot;
      }
    }
    const quietFor = now - Math.max(input.lastMove, s.lastShotEnd, s.lastScrollAt);
    if (!shot && !moving && !reduced && quietFor > 3000 && now - s.lastShotEnd > s.cooldown) {
      startShot(Math.random() < 0.6 ? "dance" : "talk", t);
      shot = s.shot;
    }

    // --- 3. Which clip
    if (shot?.kind === "jump") {
      const p = (t - shot.start) * JUMP_SPEED;
      fadeTo(p < 1.33 ? "Jump_Start" : p < 1.48 ? "Jump_Loop" : "Jump_Land", true, 0.12, JUMP_SPEED);
    } else if (shot?.kind === "point") fadeTo("Interact", true, 0.25);
    else if (shot?.kind === "dance") fadeTo("Dance_Loop", false, 0.35);
    else if (shot?.kind === "talk") fadeTo("Idle_Talking_Loop", false, 0.35);
    else fadeTo(GAIT_CLIP[s.gait], false, moving ? 0.3 : 0.4);

    // --- 4. Build-up on load (feet to head, grid spreading out from under him), and at the end
    // of the intro the body dissolves from the feet up as the camera pulls away, leaving only
    // the GPS trail of the route he walked (Trail.tsx) for the last shot.
    const born = reduced ? 1 : clamp((t - s.bornAt - 0.2) / REVEAL_DUR, 0, 1);
    const reveal = 1 - Math.pow(1 - born, 3); // ease out
    const dissolve = reduced ? 0 : smoothstep(introProgress(scrollY), 0.8, 0.92) * 1.08;
    const uniforms = uniformsRef.current;
    if (uniforms) {
      uniforms.uTime.value = t;
      uniforms.uScan.value = reduced ? 0 : 1;
      uniforms.uReveal.value = born >= 1 ? 1.2 : -0.04 + reveal * 1.1;
      uniforms.uDissolve.value = dissolve;
    }
    const faceOn = reveal * 1.1 > HEAD_H && dissolve < HEAD_H;
    faceRef.current.forEach((m) => (m.visible = faceOn));
    floorRef.current?.setGrow(born >= 1 ? 99 : smoothstep(born, 0.05, 0.9) * 8);

    // --- 5. Head, neck and chest turn toward the cursor (or the phone's tilt, or a slow drift).
    const [target, headPos, dir] = s.v;
    const auto = input.source === "auto";
    s.ndc.set(auto ? Math.sin(t * 0.35) * 0.6 : input.x, auto ? 0.1 + Math.sin(t * 0.23) * 0.3 : input.y);
    s.ray.setFromCamera(s.ndc, camera);
    bones.head.getWorldPosition(headPos);
    // A point on the cursor's ray, a bit in front of the camera: "looking at the cursor" = looking at you.
    s.ray.ray.at(camera.position.distanceTo(headPos) * 0.55, target);
    dir.subVectors(target, headPos);
    let yaw = Math.atan2(dir.x, dir.z); // the figure faces +z, so this is relative to his body
    let pitch = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
    // While moving or gesturing, the animation gets more say and the cursor less. When the camera
    // is behind him, he stops trying to look back (turning that far would break his neck).
    const behind = THREE.MathUtils.smoothstep(Math.abs(yaw), 1.6, 2.3);
    const weight = (shot ? 0.55 : moving ? 0.5 : 1) * (1 - behind);
    yaw = clamp(yaw, -1.2, 1.2) * weight;
    pitch = clamp(pitch, -0.6, 0.6) * weight;
    const lookK = reduced ? 4 : 10;
    s.lookYaw = damp(s.lookYaw, yaw, lookK, dt);
    s.lookPitch = damp(s.lookPitch, pitch, lookK, dt);

    // Spread the turn over the spine so it looks natural: chest a little, head the most.
    const right = s.v[0].set(Math.cos(s.lookYaw), 0, -Math.sin(s.lookYaw));
    rotateBoneWorld(bones.chest, UP, s.lookYaw * 0.2, s.q);
    rotateBoneWorld(bones.neck, UP, s.lookYaw * 0.35, s.q);
    rotateBoneWorld(bones.head, UP, s.lookYaw * 0.45, s.q);
    rotateBoneWorld(bones.chest, right, -s.lookPitch * 0.15, s.q);
    rotateBoneWorld(bones.neck, right, -s.lookPitch * 0.35, s.q);
    rotateBoneWorld(bones.head, right, -s.lookPitch * 0.5, s.q);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    st.current.pendingClick = true; // the render loop owns the clock, so it starts the reaction
  };
  const setHover = (on: boolean) => {
    useStore.getState().set({ hoverCharacter: on });
    document.body.style.cursor = on ? "pointer" : "";
  };

  return (
    <group>
      <Floor ref={floorRef} color={ACCENT} />
      {!reduced && <Dust color={ACCENT} />}
      {!reduced && <Trail ref={trailRef} color={ACCENT} />}
      {/* Invisible hit area: the only thing the pointer raycasts against. */}
      <mesh
        visible={false}
        position-y={HEIGHT * 0.5}
        onClick={onClick}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <capsuleGeometry args={[0.32, HEIGHT * 0.65, 4, 8]} />
      </mesh>
      <group ref={rootRef} scale={look.scale} position-y={look.footY}>
        <primitive object={scene} />
      </group>
    </group>
  );
}
