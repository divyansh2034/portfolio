"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { input } from "@/lib/input";
import { placementFor, screenPosOf, type Placement } from "@/lib/layout";
import { useStore, type SectionId } from "@/lib/store";
import { makeBlobShadowTexture, makeMaterials } from "./toon";

const { damp, clamp, lerp, smoothstep } = THREE.MathUtils;

type ActionKind = "wave" | "jump" | "look" | "smile";
type Action = { kind: ActionKind; start: number; dur: number };
const DURATION: Record<ActionKind, number> = { wave: 1.9, jump: 0.8, look: 2.8, smile: 1.2 };

/** Scripted "look around" path: yaw, pitch in radians. */
const LOOK_PATH: [number, number][] = [
  [-0.75, 0.05],
  [0.7, 0.15],
  [0.15, 0.38],
  [0, 0],
];

type G = THREE.Group | null;

/**
 * An original toon developer built from three.js primitives (no model file).
 * Body parts are nested groups with their pivot at the joint, so turning a group
 * turns everything attached to it (neck → head → eyes, shoulder → elbow → hand).
 */
export function Character({ reduced }: { reduced: boolean }) {
  const size = useThree((s) => s.size);
  const m = useMemo(() => makeMaterials(), []);
  const shadowTex = useMemo(() => makeBlobShadowTexture(), []);
  useEffect(
    () => () => {
      Object.values(m).forEach((mat) => mat.dispose());
      shadowTex.dispose();
    },
    [m, shadowTex],
  );

  const rootRef = useRef<G>(null);
  const bodyRef = useRef<G>(null);
  const torsoRef = useRef<G>(null);
  const neckRef = useRef<G>(null);
  const headRef = useRef<G>(null);
  const eyeLRef = useRef<G>(null);
  const eyeRRef = useRef<G>(null);
  const pupilLRef = useRef<G>(null);
  const pupilRRef = useRef<G>(null);
  const browsRef = useRef<G>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const armLRef = useRef<G>(null);
  const armRRef = useRef<G>(null);
  const elbowLRef = useRef<G>(null);
  const elbowRRef = useRef<G>(null);
  const legLRef = useRef<G>(null);
  const legRRef = useRef<G>(null);
  const phoneRef = useRef<G>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  // Animation state that changes every frame lives in a ref, not React state.
  const st = useRef({
    key: "",
    section: "hero" as SectionId,
    placement: null as Placement | null,
    headScreen: { x: 0, y: 0, halfW: 1, halfH: 1 },
    action: null as Action | null,
    lastActionEnd: 0,
    cooldown: 5000,
    nextBlink: 1.2,
    blinkStart: -10,
    secondBlink: -1,
    prevX: 0,
    clicks: 0,
    pendingClick: false,
    started: false,
    tmpQ: new THREE.Quaternion(),
    tmpE: new THREE.Euler(),
    tmpV: new THREE.Vector3(),
  });

  const startAction = (kind: ActionKind, t: number) => {
    st.current.action = { kind, start: t, dur: DURATION[kind] };
  };

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    // The render loop owns the clock, so it starts the reaction on its next frame.
    st.current.pendingClick = true;
  };

  useFrame((state, rawDt) => {
    const s = st.current;
    const dt = Math.min(rawDt, 1 / 20);
    const t = state.clock.elapsedTime;
    const now = performance.now();
    const root = rootRef.current!;
    const store = useStore.getState();

    // --- 1. Section → placement (recomputed only when section or window size changes)
    const key = `${store.section}:${size.width}x${size.height}`;
    if (key !== s.key) {
      const changedSection = store.section !== s.section;
      s.key = key;
      s.section = store.section;
      s.placement = placementFor(store.section, size.width, size.height);
      s.headScreen = screenPosOf(s.placement, size.width, size.height);
      if (changedSection && store.section === "contact" && !reduced) startAction("wave", t);
    }
    const p = s.placement!;

    if (!s.started) {
      // First frame: stand in place right away, then "pop" in by growing from tiny.
      s.started = true;
      root.position.set(p.x, p.y, 0);
      root.rotation.y = p.yaw;
      root.scale.setScalar(reduced ? p.scale : 0.001);
      s.prevX = p.x;
    }

    if (s.pendingClick) {
      s.pendingClick = false;
      // Ignore clicks while a reaction is playing; a "look around" fidget can be interrupted.
      if (!s.action || s.action.kind === "look") {
        s.clicks++;
        startAction(reduced ? "smile" : s.clicks % 2 ? "jump" : "wave", t);
      }
    }

    const move = reduced ? 1000 : 3;
    if (p.visible) root.visible = true;
    root.position.x = damp(root.position.x, p.x, move, dt);
    root.position.y = damp(root.position.y, p.y, move, dt);
    root.scale.setScalar(damp(root.scale.x, p.scale, reduced ? 1000 : 4, dt));
    root.rotation.y = damp(root.rotation.y, p.yaw, move, dt);
    const vx = (root.position.x - s.prevX) / Math.max(dt, 1e-4);
    s.prevX = root.position.x;
    const walk = reduced ? 0 : Math.min(Math.abs(vx) / 2.5, 1);

    // Off-screen and settled → tell the canvas it can stop rendering.
    const parked = !p.visible && Math.abs(root.position.y - p.y) < 0.05;
    if (parked) root.visible = false;
    if (parked !== store.parked) store.set({ parked });
    if (parked) return;

    // --- 2. Current action (click reaction or idle fidget)
    let act = s.action;
    let ap = 0;
    if (act) {
      ap = (t - act.start) / act.dur;
      if (ap >= 1) {
        s.action = act = null;
        s.lastActionEnd = now;
        s.cooldown = 4500 + Math.random() * 4000;
      }
    }
    const quietFor = now - Math.max(input.lastMove, s.lastActionEnd);
    if (!act && !reduced && p.visible && quietFor > 3000 && now - s.lastActionEnd > s.cooldown) {
      startAction(Math.random() < 0.6 ? "look" : "wave", t);
      act = s.action;
      ap = 0;
    }

    // --- 3. Where to look
    const auto = input.source === "auto";
    const tx = auto ? Math.sin(t * 0.35) * 0.6 : input.x;
    const ty = auto ? 0.1 + Math.sin(t * 0.23) * 0.25 : input.y;
    const hs = s.headScreen;
    // Aim at a point 4 units in front of the character, at the cursor's screen position.
    let yaw = Math.atan2((tx - hs.x) * hs.halfW, 4);
    let pitch = Math.atan2((ty - hs.y) * hs.halfH, 4);
    if (act?.kind === "look") {
      const [ly, lp] = LOOK_PATH[Math.min(LOOK_PATH.length - 1, Math.floor(ap * LOOK_PATH.length))];
      yaw = ly;
      pitch = lp;
    } else if (p.pose === "phone") {
      // Mostly reads the phone, glances up at the cursor now and then.
      const glance = smoothstep(Math.sin(t * 0.6), 0.55, 0.8);
      yaw = lerp(0.3, yaw, glance);
      pitch = lerp(-0.5, pitch, glance);
    }
    yaw = clamp(yaw - root.rotation.y, -0.9, 0.9); // body is turned; head makes up the rest
    pitch = clamp(pitch, -0.55, 0.45);

    const headK = reduced ? 3 : 6;
    const neck = neckRef.current!;
    const torso = torsoRef.current!;
    neck.rotation.y = damp(neck.rotation.y, yaw * 0.7, headK, dt);
    neck.rotation.x = damp(neck.rotation.x, -pitch * 0.75, headK, dt);
    torso.rotation.y = damp(torso.rotation.y, yaw * 0.3, 3, dt);
    torso.rotation.x = damp(torso.rotation.x, -pitch * 0.1, 3, dt);
    // Eyes move fastest, then head, then body: that order is what makes it feel alive.
    const px = clamp(yaw / 0.9, -1, 1) * 0.03;
    const py = clamp(pitch / 0.5, -1, 1) * 0.026;
    for (const pupil of [pupilLRef.current!, pupilRRef.current!]) {
      pupil.position.x = damp(pupil.position.x, px, 18, dt);
      pupil.position.y = damp(pupil.position.y, py, 18, dt);
    }

    // --- 4. Idle life: breathing and weight shift
    const breath = reduced ? 0 : Math.sin(t * 1.7);
    const sway = reduced ? 0 : Math.sin(t * 0.55);
    torso.scale.set(1 - breath * 0.006, 1 + breath * 0.014, 1 + breath * 0.008);
    const head = headRef.current!;
    let headTilt = -sway * 0.04;

    // Arm targets (radians); start from a relaxed pose and layer things on top.
    let shRz = 0.14 + breath * 0.015;
    let shLz = -0.14 - breath * 0.015;
    let shRx = Math.sin(t * 10) * 0.5 * walk;
    const shLx = -Math.sin(t * 10) * 0.5 * walk;
    let elRx = -0.15;
    let elRz = 0;
    let browLift = 0;
    let mouthOpen = 1;
    let eyeWide = 1;
    let jumpY = 0;
    let squash = 1;

    if (p.pose === "phone" && act?.kind !== "wave") {
      shRx = -1.0;
      shRz = 0.35;
      elRx = -1.35;
    }

    if (act?.kind === "wave") {
      const e = smoothstep(ap, 0, 0.15) * (1 - smoothstep(ap, 0.85, 1));
      shRz = lerp(shRz, 2.6, e);
      shRx = lerp(shRx, 0, e);
      elRx = lerp(elRx, 0, e);
      elRz = e * (0.35 + Math.sin(ap * Math.PI * 8) * 0.4);
      headTilt += e * 0.12;
      browLift = e * 0.025;
    } else if (act?.kind === "jump") {
      if (ap < 0.2) squash = 1 - 0.12 * Math.sin((ap / 0.2) * (Math.PI / 2));
      else if (ap < 0.8) {
        const u = (ap - 0.2) / 0.6;
        jumpY = Math.sin(u * Math.PI) * 0.6;
        squash = 1 + 0.07 * Math.sin(u * Math.PI);
        const air = Math.sin(u * Math.PI);
        shRz = lerp(shRz, 1.1, air);
        shLz = lerp(shLz, -1.1, air);
        browLift = 0.04 * air;
        mouthOpen = 1 + 1.4 * air;
        eyeWide = 1 + 0.12 * air;
      } else squash = 1 - 0.1 * Math.sin(((ap - 0.8) / 0.2) * Math.PI);
    } else if (act?.kind === "smile") {
      const e = Math.sin(ap * Math.PI);
      browLift = 0.03 * e;
      mouthOpen = 1 + 0.5 * e;
    }

    const body = bodyRef.current!;
    body.position.x = sway * 0.025;
    body.position.y = jumpY + Math.abs(Math.sin(t * 10)) * 0.06 * walk;
    body.rotation.z = sway * 0.02;
    body.scale.y = damp(body.scale.y, squash, 25, dt);
    body.scale.x = body.scale.z = 1 + (1 - body.scale.y) * 0.5;
    torso.rotation.z = damp(torso.rotation.z, -Math.sign(vx) * 0.08 * walk, 6, dt);
    head.rotation.z = damp(head.rotation.z, headTilt, 5, dt);

    const armK = 10;
    const armR = armRRef.current!;
    const armL = armLRef.current!;
    armR.rotation.z = damp(armR.rotation.z, shRz, armK, dt);
    armR.rotation.x = damp(armR.rotation.x, shRx, armK, dt);
    armL.rotation.z = damp(armL.rotation.z, shLz, armK, dt);
    armL.rotation.x = damp(armL.rotation.x, shLx, armK, dt);
    elbowRRef.current!.rotation.x = damp(elbowRRef.current!.rotation.x, elRx, armK, dt);
    elbowRRef.current!.rotation.z = damp(elbowRRef.current!.rotation.z, elRz, 14, dt);
    elbowLRef.current!.rotation.x = -0.15;
    legLRef.current!.rotation.x = -Math.sin(t * 10) * 0.55 * walk;
    legRRef.current!.rotation.x = Math.sin(t * 10) * 0.55 * walk;
    legLRef.current!.rotation.z = -sway * 0.02;
    legRRef.current!.rotation.z = -sway * 0.02;

    const shadow = shadowRef.current!;
    shadow.scale.setScalar(1 - jumpY * 0.5);
    (shadow.material as THREE.MeshBasicMaterial).opacity = 1 - jumpY;

    // --- 5. Blinking: random gaps, sometimes a double blink
    if (t > s.nextBlink) {
      s.blinkStart = t;
      s.nextBlink = t + 2 + Math.random() * 4;
      if (Math.random() < 0.2) s.secondBlink = t + 0.28;
    }
    if (s.secondBlink > 0 && t > s.secondBlink) {
      s.blinkStart = t;
      s.secondBlink = -1;
    }
    const b = (t - s.blinkStart) / 0.16;
    const lid = b >= 0 && b < 1 ? 1 - Math.sin(b * Math.PI) * 0.92 : 1;
    eyeLRef.current!.scale.y = eyeRRef.current!.scale.y = lid * eyeWide;
    browsRef.current!.position.y = damp(browsRef.current!.position.y, browLift, 12, dt);
    mouthRef.current!.scale.y = damp(mouthRef.current!.scale.y, mouthOpen, 12, dt);

    // --- 6. Floating phone: hovers beside the character (never in front of the face),
    //        or sits in its hand in "phone" pose
    const phone = phoneRef.current!;
    const a = reduced ? 0 : t;
    const inHand = p.pose === "phone" && act?.kind !== "wave";
    const target = s.tmpV.set(
      inHand ? 0.36 : 0.95 + Math.sin(a * 0.5) * 0.08,
      inHand ? 1.5 : 1.75 + Math.sin(a * 1.4) * 0.08,
      inHand ? 0.62 : 0.2 + Math.cos(a * 0.5) * 0.15,
    );
    phone.position.lerp(target, 1 - Math.exp(-5 * dt));
    s.tmpE.set(inHand ? -0.35 : 0.1, inHand ? Math.PI + 0.25 : -0.3 + Math.sin(a * 0.6) * 0.5, inHand ? 0 : 0.15);
    phone.quaternion.slerp(s.tmpQ.setFromEuler(s.tmpE), 1 - Math.exp(-5 * dt));
  });

  const setHover = (on: boolean) => {
    useStore.getState().set({ hoverCharacter: on });
    document.body.style.cursor = on ? "pointer" : "";
  };

  return (
    <group ref={rootRef}>
      <mesh ref={shadowRef} rotation-x={-Math.PI / 2} position-y={0.005}>
        <planeGeometry args={[1.5, 1.5]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>

      {/* Invisible hit area: the only object the pointer raycasts against. */}
      <mesh
        visible={false}
        position-y={1.3}
        onClick={onClick}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <capsuleGeometry args={[0.6, 1.3, 4, 8]} />
      </mesh>

      <group ref={bodyRef}>
        {/* Legs: pivot at the hip */}
        {([-1, 1] as const).map((side) => (
          <group key={side} ref={side < 0 ? legLRef : legRRef} position={[0.16 * side, 0.76, 0]}>
            <mesh position-y={-0.33} material={m.pants}>
              <capsuleGeometry args={[0.12, 0.42, 6, 12]} />
            </mesh>
            <mesh position={[0, -0.66, 0.07]} scale={[1, 0.6, 1.5]} material={m.shoe}>
              <sphereGeometry args={[0.14, 16, 12]} />
            </mesh>
            <mesh position={[0, -0.72, 0.07]} scale={[1.02, 0.18, 1.52]} material={m.sole}>
              <sphereGeometry args={[0.14, 16, 8]} />
            </mesh>
          </group>
        ))}

        {/* Torso: pivot at the waist */}
        <group ref={torsoRef} position-y={0.76}>
          <mesh position-y={0.4} scale={[1.05, 1, 0.82]} material={m.hoodie}>
            <capsuleGeometry args={[0.36, 0.32, 8, 20]} />
          </mesh>
          <RoundedBox args={[0.38, 0.15, 0.05]} radius={0.02} position={[0, 0.2, 0.29]} material={m.hoodieShade} />
          {/* Hood bunched at the back of the neck */}
          <mesh position={[0, 0.88, -0.06]} rotation-x={Math.PI / 2} material={m.hoodieShade}>
            <torusGeometry args={[0.2, 0.085, 10, 24]} />
          </mesh>
          {/* Hoodie strings */}
          {[-0.07, 0.07].map((x) => (
            <group key={x} position={[x, 0.72, 0.29]}>
              <mesh material={m.accent}>
                <cylinderGeometry args={[0.012, 0.012, 0.22, 6]} />
              </mesh>
              <mesh position-y={-0.12} material={m.accent}>
                <sphereGeometry args={[0.02, 8, 6]} />
              </mesh>
            </group>
          ))}
          {/* Headphones resting around the neck */}
          <mesh position-y={0.95} rotation-x={-Math.PI / 2} material={m.accent}>
            <torusGeometry args={[0.24, 0.03, 8, 24, Math.PI]} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side} position={[0.24 * side, 0.93, 0.03]} rotation-z={Math.PI / 2}>
              <mesh material={m.accent}>
                <cylinderGeometry args={[0.085, 0.085, 0.06, 16]} />
              </mesh>
              <mesh position-y={-0.035 * side} material={m.phone}>
                <cylinderGeometry args={[0.065, 0.065, 0.02, 16]} />
              </mesh>
            </group>
          ))}

          {/* Arms: shoulder → elbow → hand */}
          {([-1, 1] as const).map((side) => (
            <group key={side} ref={side < 0 ? armLRef : armRRef} position={[0.38 * side, 0.78, 0]}>
              <mesh position-y={-0.15} material={m.hoodie}>
                <capsuleGeometry args={[0.095, 0.18, 6, 12]} />
              </mesh>
              <group ref={side < 0 ? elbowLRef : elbowRRef} position-y={-0.3}>
                <mesh position-y={-0.13} material={m.hoodie}>
                  <capsuleGeometry args={[0.09, 0.16, 6, 12]} />
                </mesh>
                <mesh position-y={-0.29} material={m.skin}>
                  <sphereGeometry args={[0.1, 16, 12]} />
                </mesh>
              </group>
            </group>
          ))}

          {/* Neck: pivot where it meets the body; the head follows the cursor from here */}
          <group ref={neckRef} position-y={0.9}>
            <mesh position-y={0.05} material={m.skin}>
              <cylinderGeometry args={[0.09, 0.1, 0.16, 12]} />
            </mesh>
            <group ref={headRef} position-y={0.44}>
              <mesh scale={[1, 0.95, 0.95]} material={m.skin}>
                <sphereGeometry args={[0.42, 32, 24]} />
              </mesh>
              {[-1, 1].map((side) => (
                <mesh key={side} position={[0.41 * side, 0, 0]} scale={[0.6, 1, 0.8]} material={m.skin}>
                  <sphereGeometry args={[0.085, 12, 10]} />
                </mesh>
              ))}

              {/* Hair: a cap tilted back, a fringe and one tuft */}
              <mesh position-y={0.02} rotation-x={-0.35} material={m.hair}>
                <sphereGeometry args={[0.445, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
              </mesh>
              {[
                [-0.16, 0.3, 0.27, 0.35],
                [0, 0.33, 0.3, 0],
                [0.16, 0.3, 0.26, -0.35],
              ].map(([x, y, z, rz]) => (
                <mesh key={x} position={[x, y, z]} rotation-z={rz} scale={[1.25, 0.7, 0.8]} material={m.hair}>
                  <sphereGeometry args={[0.13, 14, 10]} />
                </mesh>
              ))}
              <mesh position={[0.06, 0.45, 0.02]} rotation-z={-0.45} scale={[0.8, 1.5, 0.8]} material={m.hair}>
                <sphereGeometry args={[0.09, 12, 10]} />
              </mesh>

              {/* Eyes: the white scales flat to blink; the pupil slides to look around */}
              {([-1, 1] as const).map((side) => (
                <group key={side} ref={side < 0 ? eyeLRef : eyeRRef} position={[0.15 * side, 0.03, 0.34]}>
                  <mesh scale={[1, 1.2, 0.55]} material={m.eyeWhite}>
                    <sphereGeometry args={[0.095, 20, 14]} />
                  </mesh>
                  <group ref={side < 0 ? pupilLRef : pupilRRef} position-z={0.04}>
                    <mesh scale={[1, 1.1, 0.45]} material={m.pupil}>
                      <sphereGeometry args={[0.055, 16, 12]} />
                    </mesh>
                    <mesh position={[0.018, 0.024, 0.03]} material={m.highlight}>
                      <sphereGeometry args={[0.017, 8, 6]} />
                    </mesh>
                  </group>
                </group>
              ))}
              <group ref={browsRef}>
                {[-1, 1].map((side) => (
                  <mesh
                    key={side}
                    position={[0.15 * side, 0.19, 0.335]}
                    rotation-z={Math.PI / 2 + 0.12 * side}
                    material={m.hair}
                  >
                    <capsuleGeometry args={[0.02, 0.09, 4, 8]} />
                  </mesh>
                ))}
              </group>
              <mesh position={[0, -0.06, 0.39]} material={m.skin}>
                <sphereGeometry args={[0.035, 10, 8]} />
              </mesh>
              <mesh ref={mouthRef} position={[0, -0.17, 0.36]} rotation-z={Math.PI} material={m.pupil}>
                <torusGeometry args={[0.06, 0.016, 6, 16, Math.PI]} />
              </mesh>
              {[-1, 1].map((side) => (
                <mesh key={side} position={[0.25 * side, -0.09, 0.3]} scale={[1, 0.6, 0.3]} material={m.blush}>
                  <sphereGeometry args={[0.06, 12, 8]} />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      </group>

      {/* Floating phone with a tiny app on screen */}
      <group ref={phoneRef} position={[0.9, 1.75, 0.2]}>
        <RoundedBox args={[0.24, 0.42, 0.035]} radius={0.03} smoothness={3} material={m.phone} />
        <mesh position-z={0.019}>
          <planeGeometry args={[0.2, 0.36]} />
          <meshBasicMaterial color="#1e2612" />
        </mesh>
        {[0.11, 0.04, -0.03].map((y, i) => (
          <mesh key={y} position={[i === 0 ? 0 : -0.02, y, 0.02]} material={m.screen}>
            <planeGeometry args={[i === 0 ? 0.15 : 0.11, 0.035]} />
          </mesh>
        ))}
        <mesh position={[0, -0.12, 0.02]} material={m.screen}>
          <circleGeometry args={[0.035, 16]} />
        </mesh>
      </group>
    </group>
  );
}
