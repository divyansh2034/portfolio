"use client";

import { useEffect, useRef } from "react";
import { pathLength, simulateTrip, type Pt } from "@/lib/kalman";
import { useReducedMotion } from "@/lib/useReducedMotion";

const POINTS_PER_SEC = 38;
const HOLD_SEC = 2.6;
const FADE_SEC = 0.6;
const TRIP_KM = 12; // the demo route is drawn as a 12 km trip
const ACCENT = "#c8ff3c";
const REJECT = "#ff7a6b";

type Trip = ReturnType<typeof simulateTrip> & { routeLen: number };

const makeTrip = (seed: number): Trip => {
  const t = simulateTrip(seed);
  return { ...t, routeLen: pathLength(t.route) };
};

/**
 * Animated illustration: noisy GPS fixes arrive one by one, drift jumps get rejected,
 * and the Kalman output draws a smooth path. Running distance totals show why raw GPS overpays.
 * Uses a 2D canvas (not WebGL): it's a few hundred lines and dots, so 2D is lighter.
 */
export function KalmanVisual() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rawKm = useRef<HTMLSpanElement>(null);
  const filtKm = useRef<HTMLSpanElement>(null);
  const routeKm = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current!;
    // Creating a canvas context allocates GPU resources (~300 ms in a throttled trace),
    // so wait until the visual is close to the screen instead of doing it during page load.
    let teardown: (() => void) | null = null;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        teardown = startDemo(
          canvas,
          { raw: rawKm.current!, filtered: filtKm.current!, route: routeKm.current! },
          reduced,
        );
      },
      { rootMargin: "400px 0px" },
    );
    near.observe(canvas);
    return () => {
      near.disconnect();
      teardown?.();
    };
  }, [reduced]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface/70">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Animation: noisy GPS points scatter around a road, drift jumps are rejected, and a filtered path follows the real road closely."
        className="min-h-0 w-full flex-1"
      />
      <dl className="grid grid-cols-3 gap-2 border-t border-line px-4 py-3 text-xs sm:px-5">
        <div>
          <dt className="text-muted">Raw GPS</dt>
          <dd className="font-display text-base text-fg tabular-nums">
            <span ref={rawKm}>0.0</span> km
          </dd>
        </div>
        <div>
          <dt className="text-accent">Kalman filtered</dt>
          <dd className="font-display text-base text-fg tabular-nums">
            <span ref={filtKm}>0.0</span> km
          </dd>
        </div>
        <div>
          <dt className="text-muted">Actual route</dt>
          <dd className="font-display text-base text-fg tabular-nums">
            <span ref={routeKm}>0.0</span> km
          </dd>
        </div>
      </dl>
    </div>
  );
}

type Readouts = { raw: HTMLElement; filtered: HTMLElement; route: HTMLElement };

/** Starts the demo on this canvas. Returns a cleanup function. */
function startDemo(canvas: HTMLCanvasElement, out: Readouts, reduced: boolean) {
  const ctx = canvas.getContext("2d")!;
  let seed = 7;
  let trip = makeTrip(seed);
  let k = reduced ? trip.raw.length : 0; // how many fixes have "arrived"
  let phase: "draw" | "hold" | "fade" = "draw";
  let phaseT = 0;
  let running = false;
  let raf = 0;
  let last = 0;
  let w = 0;
  let h = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(1);
  };

  const X = (p: Pt) => p.x * w;
  const Y = (p: Pt) => p.y * h;
  const line = (pts: Pt[], count: number) => {
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      if (i === 0) ctx.moveTo(X(pts[i]), Y(pts[i]));
      else ctx.lineTo(X(pts[i]), Y(pts[i]));
    }
    ctx.stroke();
  };

  function draw(alpha: number) {
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    // Map-like grid
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < w; x += 32) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y < h; y += 32) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    ctx.globalAlpha = alpha;
    ctx.lineCap = ctx.lineJoin = "round";
    const n = Math.floor(k);
    const { route, raw, filtered, accepted } = trip;

    // The road actually travelled
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 14;
    line(route, route.length);
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    line(route, route.length);
    ctx.setLineDash([]);

    // Raw GPS: zig-zag line + dots
    ctx.strokeStyle = "rgba(154,154,165,0.35)";
    ctx.lineWidth = 1;
    line(raw, n);
    for (let i = 0; i < n; i++) {
      const p = raw[i];
      if (accepted[i]) {
        ctx.fillStyle = "rgba(237,237,240,0.55)";
        ctx.beginPath();
        ctx.arc(X(p), Y(p), 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const s = 4.5;
        ctx.strokeStyle = REJECT;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(X(p) - s, Y(p) - s);
        ctx.lineTo(X(p) + s, Y(p) + s);
        ctx.moveTo(X(p) + s, Y(p) - s);
        ctx.lineTo(X(p) - s, Y(p) + s);
        ctx.stroke();
      }
    }

    // Kalman output
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = ACCENT;
    ctx.shadowBlur = 12;
    line(filtered, n);
    ctx.shadowBlur = 0;
    if (n > 0 && n < raw.length) {
      const head = filtered[n - 1];
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(X(head), Y(head), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(200,255,60,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(X(head), Y(head), 9 + (performance.now() / 120) % 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Running totals
    const km = (pts: Pt[]) => ((pathLength(pts.slice(0, Math.max(n, 1))) / trip.routeLen) * TRIP_KM).toFixed(1);
    out.raw.textContent = km(raw);
    out.filtered.textContent = km(filtered);
    out.route.textContent = km(route);
  }

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    phaseT += dt;
    let alpha = 1;
    if (phase === "draw") {
      k = Math.min(trip.raw.length, k + dt * POINTS_PER_SEC);
      if (k >= trip.raw.length) {
        phase = "hold";
        phaseT = 0;
      }
    } else if (phase === "hold" && phaseT > HOLD_SEC) {
      phase = "fade";
      phaseT = 0;
    } else if (phase === "fade") {
      alpha = Math.max(0, 1 - phaseT / FADE_SEC);
      if (phaseT > FADE_SEC) {
        trip = makeTrip(++seed); // a new trip every loop
        k = 0;
        phase = "draw";
        phaseT = 0;
      }
    }
    draw(alpha);
    if (running) raf = requestAnimationFrame(frame);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // Only animate while on screen.
  const io = new IntersectionObserver(([entry]) => {
    if (reduced) return;
    if (entry.isIntersecting && !running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!entry.isIntersecting) {
      running = false;
      cancelAnimationFrame(raf);
    }
  });
  io.observe(canvas);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
  };
}

export function KalmanLegend() {
  const item = "flex items-center gap-2";
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
      <li className={item}>
        <span aria-hidden className="h-px w-5 border-t border-dashed border-white/40" /> Route actually travelled
      </li>
      <li className={item}>
        <span aria-hidden className="size-1.5 rounded-full bg-white/60" /> Raw GPS fix
      </li>
      <li className={item}>
        <span aria-hidden className="font-bold leading-none text-[#ff7a6b]">×</span> Rejected drift jump
      </li>
      <li className={item}>
        <span aria-hidden className="h-0.5 w-5 rounded bg-accent" /> Kalman output
      </li>
    </ul>
  );
}
