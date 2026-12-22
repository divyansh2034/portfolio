"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { PreviewId } from "@/data/profile";
import "./ProjectPreviews.css";

/**
 * Small looping animations at the top of each project card, showing what the project does.
 * Illustrations with example data (the README's idea, not real output).
 *
 * Plain CSS loops (ProjectPreviews.css). They're paused while the card is off screen: an
 * IntersectionObserver sets `data-playing` on the frame directly, so no React re-render.
 */

/** Seconds (or ms) offset into the loop, read by the `.pv` classes as `--d`. */
const at = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

export function ProjectPreview({ id, tall = false }: { id: PreviewId; tall?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-playing", e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const View = PREVIEWS[id];
  return (
    <div
      ref={ref}
      aria-hidden
      data-preview
      className={`relative mb-6 overflow-hidden rounded-xl border border-white/[0.06] bg-bg/70 ${tall ? "h-64 md:h-72" : "h-64"}`}
    >
      <View />
    </div>
  );
}

const PREVIEWS: Record<PreviewId, () => ReactNode> = {
  dreaming: Dreaming,
  llvm: Llvm,
  triage: Triage,
  threat: Threat,
  virtuwave: VirtuWave,
};

function Caption({ children }: { children: ReactNode }) {
  return (
    <p className="absolute top-3 left-4 font-display text-[10px] tracking-[0.22em] text-muted uppercase">{children}</p>
  );
}

// ---------------------------------------------------------------- The Dreaming

/** Agents (made-up layout) and their bonds. Most bonds come back after the wake; a few don't, a few are new. */
const AGENTS: [number, number][] = [
  [98, 77], [182, 165], [259, 66], [343, 132], [427, 55], [448, 187], [532, 110],
  [616, 176], [644, 66], [728, 132], [805, 61], [819, 187], [133, 204], [357, 215],
];
const KEPT: [number, number][] = [[0, 2], [1, 3], [2, 4], [3, 6], [4, 8], [5, 7], [6, 9], [8, 10], [9, 11]];
const LOST: [number, number][] = [[0, 1], [6, 7], [3, 13]];
const NEW: [number, number][] = [[12, 1], [7, 11]];

function Dreaming() {
  const line = ([a, b]: [number, number], cls: string, i: number) => (
    <line
      key={`${cls}${a}-${b}`}
      x1={AGENTS[a][0]}
      y1={AGENTS[a][1]}
      x2={AGENTS[b][0]}
      y2={AGENTS[b][1]}
      className={`pv ${cls}`}
      style={at(i * 0.08)}
    />
  );
  return (
    <div className="absolute inset-0 [--cycle:9s]">
      <div className="absolute top-3 left-4 grid font-display text-[10px] tracking-[0.22em] uppercase [&>*]:col-start-1 [&>*]:row-start-1">
        <span className="pv pv-lab1 text-muted">Cycle 1 · bonds form</span>
        <span className="pv pv-lab2 text-accent">Wake · memory wiped</span>
        <span className="pv pv-lab3 text-muted">Cycle 2 · the same pairs return</span>
      </div>
      <svg viewBox="0 0 920 250" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid meet">
        <g stroke="var(--color-accent)" strokeOpacity="0.55" strokeWidth="1.5">
          {KEPT.map((e, i) => line(e, "pv-bond", i))}
          {LOST.map((e, i) => line(e, "pv-bond-lost", i))}
          {NEW.map((e, i) => line(e, "pv-bond-new", i))}
        </g>
        {AGENTS.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="9" fill="var(--color-accent)" fillOpacity="0.08" />
            <circle cx={x} cy={y} r="4" fill="var(--color-fg)" />
          </g>
        ))}
      </svg>
      <div className="pv pv-wake absolute inset-0 bg-accent" />
    </div>
  );
}

// ---------------------------------------------------------------- LLVM IR Diff Visualizer

/** `int square(int x) { return x * x; }` at -O0, simplified, and what mem2reg leaves of it. */
const IR: { text: string; kind?: "gone" | "new" }[] = [
  { text: "define i32 @square(i32 %x) {" },
  { text: "  %x.addr = alloca i32", kind: "gone" },
  { text: "  store i32 %x, ptr %x.addr", kind: "gone" },
  { text: "  %0 = load i32, ptr %x.addr", kind: "gone" },
  { text: "  %1 = load i32, ptr %x.addr", kind: "gone" },
  { text: "  %mul = mul nsw i32 %0, %1", kind: "gone" },
  { text: "  %mul = mul nsw i32 %x, %x", kind: "new" },
  { text: "  ret i32 %mul" },
  { text: "}" },
];

function Llvm() {
  return (
    <div className="absolute inset-0 flex flex-col [--cycle:8s]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5 font-mono text-[11px] text-muted">
        <span>square.ll</span>
        <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-accent">opt -passes=mem2reg</span>
      </div>
      <div className="flex-1 py-2 font-mono text-[11px] leading-[1.65] text-fg/75 md:text-xs">
        {IR.map((l) => (
          <div
            key={l.text}
            className={`flex overflow-hidden px-4 whitespace-pre ${l.kind ? `pv pv-ir-${l.kind}` : ""}`}
          >
            <span className="w-4 shrink-0 select-none">{l.kind === "gone" ? "−" : l.kind === "new" ? "+" : " "}</span>
            {l.text}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 border-t border-white/[0.06] px-4 py-2 font-mono text-[11px] whitespace-nowrap text-muted">
        <span className="grid [&>*]:col-start-1 [&>*]:row-start-1">
          <span className="pv pv-count-before">6 instructions</span>
          <span className="pv pv-count-after text-accent">6 → 2 instructions</span>
        </span>
        <span className="pv pv-count-after">−2 loads · −1 store</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- GitHub Issue Triage AI

function Bar({ w, className = "bg-white/10" }: { w: string; className?: string }) {
  return <span className={`inline-block h-2 rounded-full align-middle ${className}`} style={{ width: w }} />;
}

const JSON_LINES: ReactNode[] = [
  "{",
  <>
    {"  "}<K>summary</K>: <Bar w="38%" />,
  </>,
  <>
    {"  "}<K>type</K>: <S>bug</S>,
  </>,
  <>
    {"  "}<K>priority</K>: <S>high</S>,
  </>,
  <>
    {"  "}<K>labels</K>: [<S>crash</S>, <S>ios</S>],
  </>,
  <>
    {"  "}<K>impact</K>: <Bar w="30%" />
  </>,
  "}",
];

function K({ children }: { children: ReactNode }) {
  return <span className="text-fg/70">&quot;{children}&quot;</span>;
}
function S({ children }: { children: ReactNode }) {
  return <span className="text-accent">&quot;{children}&quot;</span>;
}

function Triage() {
  return (
    <div className="absolute inset-0 grid grid-cols-[2fr_3fr] gap-4 p-4 [--cycle:7s]">
      <div className="flex flex-col gap-2 rounded-lg border border-white/[0.06] bg-surface p-3">
        <p className="font-display text-[10px] tracking-[0.22em] text-muted uppercase">Issue</p>
        <Bar w="80%" className="bg-white/20" />
        <div className="mt-1 space-y-1.5">
          <Bar w="95%" />
          <Bar w="88%" />
          <Bar w="70%" />
          <Bar w="82%" />
        </div>
        <span className="pv pv-press mt-auto self-start rounded-full bg-accent px-3 py-1 text-[11px] font-medium text-accent-ink">
          Triage
        </span>
      </div>
      <div className="relative font-mono text-[11px] leading-[1.7] whitespace-pre text-muted md:text-xs">
        {JSON_LINES.map((l, i) => (
          <div key={i} className="pv pv-type" style={at(0.5 + i * 0.22)}>
            {l}
          </div>
        ))}
        <span
          className="pv pv-type absolute bottom-0 left-0 flex items-center gap-1.5 font-sans text-[11px] text-accent"
          style={at(2.2)}
        >
          ✓ Valid against the schema
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Threat Intelligence System

const FEEDS: [string, boolean][] = [
  ["VirusTotal", true],
  ["PhishTank", true],
  ["URLhaus", false],
  ["OpenPhish", true],
];

function Threat() {
  return (
    <div className="absolute inset-0 flex flex-col gap-3 p-4 [--cycle:8s]">
      <p className="truncate rounded-full border border-white/[0.08] bg-surface px-3 py-1.5 font-mono text-[11px] text-fg/80">
        http://verify-account.example/login
      </p>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        {FEEDS.map(([name, bad], i) => (
          <li key={name} className="flex items-center justify-between">
            <span className="text-fg/80">{name}</span>
            <span className="grid text-[11px] [&>*]:col-start-1 [&>*]:row-start-1">
              <span className="pv pv-pending justify-self-end text-muted" style={at(i * 0.3)}>
                checking…
              </span>
              <span
                className={`pv pv-result justify-self-end ${bad ? "text-[#ff8a84]" : "text-muted"}`}
                style={at(i * 0.3)}
              >
                {bad ? "● flagged" : "○ clean"}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        <p className="flex justify-between text-[11px] text-muted">
          <span>Severity</span>
          <span className="pv pv-result text-fg" style={at(1.2)}>
            9 / 10
          </span>
        </p>
        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
          <span className="pv pv-sev block h-full w-[90%] origin-left rounded-full bg-gradient-to-r from-[#ffbd2e] to-[#ff5f57]" />
        </span>
      </div>
      <p className="pv pv-sink flex items-center gap-2 self-start rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-[11px] text-accent">
        Severity 8+ · sent to DNS sinkhole
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- VirtuWave

const NOTES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const CYCLE = 7.2;
const SWEEP = CYCLE * 0.8; // the fingertip crosses all 12 zones in the first 80% of the loop

function VirtuWave() {
  return (
    <div className="absolute inset-0 [--cycle:7.2s]">
      <Caption>Webcam · index fingertip</Caption>
      {/* Fingertip: MediaPipe gives a landmark per joint; we only need the index tip. */}
      <div className="pv pv-finger absolute top-[34%] -ml-3 size-6 rounded-full border border-accent/70">
        <span className="absolute inset-[7px] rounded-full bg-accent shadow-[0_0_14px_3px_rgb(200_255_60/0.5)]" />
        <span className="absolute top-full left-1/2 h-10 w-px -translate-x-1/2 bg-gradient-to-b from-accent/60 to-transparent" />
      </div>
      <ol className="absolute inset-x-4 bottom-4 grid h-16 grid-cols-12 gap-1">
        {NOTES.map((n, i) => (
          <li
            key={n}
            className="pv pv-key flex items-end justify-center rounded-md border border-white/[0.06] bg-white/[0.03] pb-1.5 text-[10px] text-muted"
            style={at((SWEEP * i) / 11 - 0.12)}
          >
            {n}
          </li>
        ))}
      </ol>
    </div>
  );
}
