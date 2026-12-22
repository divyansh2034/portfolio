"use client";

import { useEffect, useRef, useState } from "react";
import type { Job } from "@/data/profile";
import { Phone, SCENES } from "@/components/ui/PhoneScenes";

/**
 * One job told as a scroll story: the bullets scroll on the left, a phone stays pinned on the
 * right and plays the screen for whichever bullet is in the middle of the viewport.
 * On phones there's no room beside the text, so each bullet gets its own smaller phone below it.
 *
 * Which bullet is active comes from an IntersectionObserver on a thin band in the middle of the
 * screen, not a scroll listener: the browser tells us when a bullet crosses it, so no work per frame.
 */
export function ExperienceStory({ job }: { job: Job }) {
  const listRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const steps = listRef.current?.querySelectorAll<HTMLElement>("[data-step]");
    if (!steps) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    steps.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  const current = job.points[active]?.scene;
  const CurrentView = current ? SCENES[current].View : null;

  return (
    <article className="grid gap-x-20 md:grid-cols-[minmax(0,1fr)_290px]">
      <div>
        <header data-reveal>
          <h3 className="font-display text-3xl font-medium tracking-tight">{job.org}</h3>
          <p className="mt-1 text-sm text-muted">{job.location}</p>
          <ul className="mt-5 space-y-1.5">
            {job.roles.map((r) => (
              <li key={r.title} className="flex flex-col gap-x-6 sm:flex-row sm:justify-between">
                <span className="text-fg">{r.title}</span>
                <span className="shrink-0 font-display text-sm text-muted tabular-nums">
                  {r.start} – {r.end}
                </span>
              </li>
            ))}
          </ul>
        </header>

        <ol ref={listRef} className="mt-10 md:mt-0">
          {job.points.map((p, i) => {
            const scene = p.scene ? SCENES[p.scene] : null;
            const on = i === active;
            return (
              <li
                key={p.text}
                data-step={i}
                className="border-t border-line py-10 first:border-t-0 md:flex md:min-h-[62vh] md:flex-col md:justify-center md:border-t-0 md:py-0"
              >
                <p
                  className={`font-display text-xs tracking-[0.22em] uppercase transition-colors duration-500 ${on ? "text-accent" : "text-muted"}`}
                >
                  {String(i + 1).padStart(2, "0")}
                  {scene && <span className="text-muted"> · {scene.label}</span>}
                </p>
                <p
                  className={`mt-4 text-lg text-pretty transition-colors duration-500 md:text-2xl md:leading-snug ${on ? "text-fg" : "text-muted/60"}`}
                >
                  {p.text}
                </p>
                {scene && (
                  // 0.62 × the full phone (290 × 600); the box reserves the scaled size.
                  <div aria-hidden className="mt-8 flex justify-center md:hidden">
                    <div className="h-[372px] w-[180px]">
                      <Phone className="origin-top-left scale-[0.62]">
                        <scene.View key={on ? "on" : "off"} />
                      </Phone>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div aria-hidden className="hidden md:block">
        <div className="sticky top-[calc(50vh-320px)] flex flex-col items-center gap-6">
          <Phone>{CurrentView && <CurrentView key={active} />}</Phone>
          <ol className="flex gap-2">
            {job.points.map((p, i) => (
              <li
                key={p.text}
                className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-6 bg-accent" : "w-1.5 bg-white/20"}`}
              />
            ))}
          </ol>
        </div>
      </div>
    </article>
  );
}
