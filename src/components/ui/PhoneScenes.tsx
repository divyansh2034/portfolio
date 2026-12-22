import type { CSSProperties, ReactNode } from "react";
import type { SceneId } from "@/data/profile";

/**
 * The phone in Experience and the animated screens inside it, one per bullet.
 *
 * Schematic on purpose: grey bars instead of real text, no real app UI, no numbers that aren't in
 * the bullet. They show *what kind* of work it was, not a copy of the company's app.
 *
 * Plain CSS animations (classes `ph-*` in globals.css), restarted by remounting the screen
 * (`key`) when its bullet becomes active. Each element's normal style is its end state and the
 * animation only plays the way in, so with reduced motion you see the finished screen.
 */

/** Animation delay for one element, read by the `ph-*` classes as `--d`. */
const at = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative h-[600px] w-[290px] shrink-0 rounded-[46px] border border-white/15 bg-[#060608] p-[9px] shadow-[0_50px_120px_-50px_rgb(200_255_60/0.35)] ${className}`}
    >
      <div className="relative h-full overflow-hidden rounded-[38px] bg-surface">
        <div className="absolute top-[11px] left-1/2 z-10 h-[24px] w-[86px] -translate-x-1/2 rounded-full bg-black" />
        <div className="flex h-12 items-center justify-between px-7 pt-1 text-[11px] font-semibold text-fg/80 tabular-nums">
          <span>9:41</span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-3 rounded-[2px] bg-fg/60" />
            <span className="h-2.5 w-5 rounded-[3px] border border-fg/50 p-px">
              <span className="block h-full w-3/4 rounded-[1px] bg-fg/70" />
            </span>
          </span>
        </div>
        <div className="absolute inset-x-0 top-12 bottom-7 px-5">{children}</div>
        <div className="absolute bottom-2 left-1/2 h-1 w-28 -translate-x-1/2 rounded-full bg-fg/30" />
      </div>
    </div>
  );
}

export const SCENES: Record<SceneId, { label: string; View: () => ReactNode }> = {
  app: { label: "Ownership", View: AppScene },
  pipeline: { label: "Reliability", View: PipelineScene },
  route: { label: "Location", View: RouteScene },
  scan: { label: "Claims", View: ScanScene },
  oncall: { label: "On-call", View: OnCallScene },
};

// ---------------------------------------------------------------- building blocks

function Bar({ w, className = "bg-white/10" }: { w: string; className?: string }) {
  return <span className={`block h-2 rounded-full ${className}`} style={{ width: w }} />;
}

function Title({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <header className="ph-in mt-2 mb-5">
      <p className="font-display text-[10px] tracking-[0.22em] text-muted uppercase">{kicker}</p>
      <h4 className="mt-1 font-display text-[22px] leading-tight font-medium tracking-tight">{children}</h4>
    </header>
  );
}

function Check({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <span
      className={`grid size-5 shrink-0 place-items-center rounded-full bg-accent text-accent-ink ${className}`}
      style={style}
    >
      <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M2.5 6.2 5 8.6l4.5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function Card({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`rounded-2xl border border-white/[0.06] bg-surface-2 p-3.5 ${className}`} style={style}>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- 01 the app, end to end

const FLOW = ["Design", "API", "Release", "Monitor"];

function AppScene() {
  return (
    <div className="flex h-full flex-col">
      <Title kicker="For 30K+ employees">Expenses</Title>
      <Card className="ph-in" style={at(100)}>
        <Bar w="34%" />
        <span className="mt-3 block h-5 w-28 rounded-md bg-white/15" />
        <span className="mt-4 block h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
          <span className="ph-grow block h-full w-2/3 rounded-full bg-accent" style={at(400)} />
        </span>
      </Card>
      <ul className="mt-4 space-y-2.5">
        {[62, 48, 70, 54].map((w, i) => (
          <li key={w} className="ph-in flex items-center gap-3" style={at(250 + i * 110)}>
            <span className="size-9 shrink-0 rounded-xl bg-white/[0.07]" />
            <span className="flex-1 space-y-1.5">
              <Bar w={`${w}%`} className="bg-white/15" />
              <Bar w="38%" />
            </span>
            <Bar w="34px" className="bg-white/15" />
          </li>
        ))}
      </ul>
      <ol className="mt-auto flex items-center justify-between text-[9.5px] font-medium">
        {FLOW.map((step, i) => (
          <li key={step} className="ph-in flex items-center gap-0.5" style={at(900 + i * 280)}>
            <span className="rounded-full border border-accent/40 bg-accent/10 px-1.5 py-1 text-accent">{step}</span>
            {i < FLOW.length - 1 && <span className="text-muted/70">›</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------- 02 CI/CD + error monitoring

function PipelineScene() {
  return (
    <div className="flex h-full flex-col">
      <Title kicker="CI/CD">Release pipeline</Title>
      <Card className="ph-in flex items-center gap-3 text-sm">
        <Check className="ph-pop" style={at(200)} />
        Commit
        <span className="ml-auto h-1.5 w-14 overflow-hidden rounded-full bg-white/[0.07]">
          <span className="ph-grow block h-full w-full bg-accent/70" style={at(300)} />
        </span>
      </Card>
      <span aria-hidden className="ph-growy mx-auto block h-6 w-px bg-white/15" style={at(600)} />
      <div className="grid grid-cols-2 gap-2.5">
        {["iOS", "Android"].map((os, i) => (
          <Card key={os} className="ph-in" style={at(800 + i * 120)}>
            <p className="flex items-center justify-between text-sm font-medium">
              {os}
              <Check className="ph-pop" style={at(1300 + i * 250)} />
            </p>
            <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <span className="ph-grow block h-full w-full bg-accent" style={at(900 + i * 250)} />
            </span>
            <p className="mt-2 text-[10px] text-muted">Build</p>
          </Card>
        ))}
      </div>
      <Card className="ph-in mt-auto" style={at(1500)}>
        <p className="font-display text-[10px] tracking-[0.22em] text-muted uppercase">Sentry</p>
        <div className="mt-2.5 grid text-sm [&>*]:col-start-1 [&>*]:row-start-1">
          <p className="ph-out flex items-center gap-2" style={at(2600)}>
            <span className="size-2 rounded-full bg-[#ff5f57] shadow-[0_0_0_4px_rgb(255_95_87/0.15)]" />
            Unhandled exception
          </p>
          <p className="ph-in flex items-center gap-2" style={at(2900)}>
            <Check />
            Resolved
          </p>
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- 03 GPS travel reimbursement

/** The road, in SVG units (250 × 300). */
const ROUTE: [number, number][] = [
  [28, 282], [52, 236], [92, 214], [120, 176], [112, 136], [146, 106], [196, 96], [214, 58], [226, 22],
];
/** Raw GPS readings scattered around the road (made up, for the picture). */
const READINGS: [number, number][] = [
  [36, 262], [66, 228], [84, 222], [108, 192], [124, 160], [104, 140], [134, 112], [166, 104], [188, 92], [208, 72], [222, 40],
];
const OUTLIER: [number, number] = [56, 150];

/** Smooth curve through the points (Catmull-Rom turned into cubic Béziers). */
function smoothPath(p: [number, number][]) {
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [p0, p1, p2, p3] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}
const ROAD = smoothPath(ROUTE);

function RouteScene() {
  const end = ROUTE[ROUTE.length - 1];
  return (
    <div className="flex h-full flex-col">
      <Title kicker="Travel">Trip distance</Title>
      <Card
        className="ph-in relative flex-1 overflow-hidden bg-[length:24px_24px] p-0 [background-image:linear-gradient(rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.04)_1px,transparent_1px)]"
        style={at(80)}
      >
        <svg viewBox="0 0 250 300" className="absolute inset-0 size-full p-3">
          <path d={ROAD} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="14" strokeLinecap="round" />
          {READINGS.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.6" fill="rgb(237 237 240 / 0.55)" className="ph-pop" style={at(200 + i * 70)} />
          ))}
          <g className="ph-pop" style={at(700)}>
            <circle cx={OUTLIER[0]} cy={OUTLIER[1]} r="3" fill="#ff5f57" />
            <circle cx={OUTLIER[0]} cy={OUTLIER[1]} r="8" fill="none" stroke="#ff5f57" strokeOpacity="0.4" />
          </g>
          <path
            d={ROAD}
            pathLength={1}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="ph-draw"
            style={at(900)}
          />
          <circle cx={ROUTE[0][0]} cy={ROUTE[0][1]} r="5" fill="var(--color-accent)" />
          <g className="ph-pop" style={at(2500)}>
            <circle cx={end[0]} cy={end[1]} r="9" fill="var(--color-accent)" fillOpacity="0.2" />
            <circle cx={end[0]} cy={end[1]} r="5" fill="var(--color-accent)" />
          </g>
        </svg>
      </Card>
      <Card className="ph-in mt-3 flex items-center gap-3" style={at(2600)}>
        <Check />
        <span className="text-sm">Paid for the route travelled</span>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- 04 OCR bill scanning + AI checks

function ScanScene() {
  return (
    <div className="flex h-full flex-col">
      <Title kicker="Claims">Scan a bill</Title>
      <div className="ph-in relative mx-auto h-[190px] w-[160px]" style={at(80)}>
        <div className="absolute inset-0 space-y-2.5 rounded-lg bg-white/[0.07] px-4 py-5">
          <Bar w="55%" className="mx-auto bg-white/20" />
          <Bar w="40%" className="mx-auto" />
          <div className="space-y-2 pt-3">
            {[80, 64, 72, 58].map((w) => (
              <Bar key={w} w={`${w}%`} />
            ))}
          </div>
          <div className="flex justify-between border-t border-dashed border-white/15 pt-3">
            <Bar w="30%" className="bg-white/20" />
            <Bar w="22%" className="bg-accent/80" />
          </div>
        </div>
        {/* Viewfinder corners */}
        {["top-0 left-0 border-t-2 border-l-2", "top-0 right-0 border-t-2 border-r-2", "bottom-0 left-0 border-b-2 border-l-2", "right-0 bottom-0 border-r-2 border-b-2"].map(
          (c) => (
            <span key={c} className={`absolute -m-2 size-5 rounded-[3px] border-accent ${c}`} />
          ),
        )}
        <span
          className="ph-scan absolute inset-x-1 top-[92%] h-0.5 rounded-full bg-accent shadow-[0_0_16px_3px_rgb(200_255_60/0.5)] motion-reduce:hidden"
          style={at(300)}
        />
      </div>
      <dl className="mt-6 space-y-2 text-xs">
        {["Merchant", "Date", "Amount"].map((f, i) => (
          <div key={f} className="ph-in flex items-center justify-between" style={at(1700 + i * 150)}>
            <dt className="text-muted">{f}</dt>
            <dd className="w-24">
              <Bar w="100%" className={i === 2 ? "bg-accent/70" : "bg-white/15"} />
            </dd>
          </div>
        ))}
      </dl>
      <ul className="mt-auto grid gap-2 text-sm">
        {["Duplicate check", "Anomaly check", "Fraud-risk score"].map((c, i) => (
          <li key={c} className="ph-in flex items-center gap-2.5 rounded-xl bg-surface-2 px-3 py-2" style={at(2300 + i * 180)}>
            <Check />
            {c}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- 05 on-call

const INCIDENT = [
  { label: "Alert", dot: "bg-[#ff5f57]" },
  { label: "Triage", dot: "bg-[#ffbd2e]" },
  { label: "Hotfix shipped", dot: "bg-accent" },
  { label: "Root cause fixed", dot: "bg-accent" },
];

function OnCallScene() {
  return (
    <div className="flex h-full flex-col">
      <Title kicker="On-call">Incident</Title>
      <ol className="relative ml-2 space-y-6 border-l border-transparent pl-6">
        <span aria-hidden className="ph-growy absolute top-1 bottom-1 -left-px w-px bg-white/15" style={at(100)} />
        {INCIDENT.map((s, i) => (
          <li key={s.label} className="ph-in relative" style={at(250 + i * 420)}>
            <span className={`absolute top-1 -left-[29px] size-2.5 rounded-full ring-4 ring-surface ${s.dot}`} />
            <p className="text-sm font-medium">{s.label}</p>
            <div className="mt-2 space-y-1.5">
              <Bar w={`${70 - i * 8}%`} />
              <Bar w={`${45 + i * 6}%`} />
            </div>
          </li>
        ))}
      </ol>
      <Card className="ph-in mt-auto flex items-center gap-3" style={at(2100)}>
        <Check />
        <span className="text-sm">Resolved</span>
      </Card>
    </div>
  );
}
