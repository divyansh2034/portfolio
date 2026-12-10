import { profile } from "@/data/profile";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { KalmanLegend, KalmanVisual } from "@/components/ui/KalmanVisual";

export function FeaturedWork() {
  const f = profile.featured;
  return (
    <section
      id="work"
      data-section="work"
      aria-labelledby="work-title"
      className="mx-auto max-w-6xl px-6 py-28 md:py-40"
    >
      <SectionHeading id="work-title" index="03" eyebrow={f.eyebrow} title={f.title} />
      <div className="grid gap-10 md:grid-cols-5 md:gap-14">
        <div data-reveal className="space-y-8 md:col-span-2">
          <div>
            <h3 className="mb-2 font-display text-xs uppercase tracking-[0.2em] text-accent">The problem</h3>
            <p className="text-lg text-pretty text-muted">{f.problem}</p>
          </div>
          <div>
            <h3 className="mb-2 font-display text-xs uppercase tracking-[0.2em] text-accent">What I built</h3>
            <p className="text-lg text-pretty text-muted">{f.solution}</p>
          </div>
          <ul className="flex flex-wrap gap-2" aria-label="Tech stack">
            {f.stack.map((s) => (
              <li key={s} className="rounded-full border border-line px-3 py-1 text-xs text-muted">
                {s}
              </li>
            ))}
          </ul>
        </div>
        <figure data-reveal className="space-y-4 md:col-span-3">
          <div className="aspect-[4/3] w-full">
            <KalmanVisual />
          </div>
          <KalmanLegend />
          <figcaption className="text-xs text-muted/80">{f.visualNote}</figcaption>
        </figure>
      </div>
    </section>
  );
}
