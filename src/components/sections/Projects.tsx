import { profile } from "@/data/profile";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ArrowUpRight } from "@/components/ui/Icons";
import { TiltCard } from "@/components/ui/TiltCard";
import { ProjectPreview } from "@/components/ui/ProjectPreviews";

export function Projects() {
  return (
    <section
      id="projects"
      data-section="projects"
      aria-labelledby="projects-title"
      className="mx-auto max-w-6xl px-6 py-28 md:py-40"
    >
      <SectionHeading id="projects-title" index="03" eyebrow="Projects" title="Things I've built" />
      <ul className="grid gap-5 md:grid-cols-2">
        {profile.projects.map((p, i) => (
          <li key={p.slug} data-reveal className={i === 0 ? "md:col-span-2" : ""}>
            <TiltCard>
            <article className="group flex h-full flex-col rounded-2xl border border-line bg-surface/85 p-6 transition-colors hover:border-accent/40 md:p-8">
              {p.preview && <ProjectPreview id={p.preview} tall={i === 0} />}
              <header className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-medium tracking-tight">{p.name}</h3>
                  <p className="mt-2 text-pretty text-fg/90">{p.hook}</p>
                </div>
                {p.links.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="hover"
                    aria-label={`${p.name} on ${l.label}`}
                    className="shrink-0 rounded-full border border-line p-2.5 text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    <ArrowUpRight />
                  </a>
                ))}
              </header>

              <p className="mb-4 text-sm text-pretty text-muted">
                <span className="text-fg">Problem: </span>
                {p.problem}
              </p>
              <ul className={`mb-6 space-y-2 text-sm text-muted ${i === 0 ? "md:columns-2 md:gap-10" : ""}`}>
                {p.built.map((b) => (
                  <li key={b} className="flex gap-3 break-inside-avoid">
                    <span aria-hidden className="mt-2 h-px w-2.5 shrink-0 bg-accent" />
                    <span className="text-pretty">{b}</span>
                  </li>
                ))}
              </ul>
              {"highlight" in p && p.highlight && (
                <p className="mb-6 rounded-xl border border-accent/20 bg-accent/5 p-4 text-sm text-pretty text-fg/90">
                  {p.highlight}
                </p>
              )}
              <ul className="mt-auto flex flex-wrap gap-2" aria-label="Tech stack">
                {p.stack.map((s) => (
                  <li key={s} className="rounded-full bg-surface-2 px-3 py-1 text-xs text-muted">
                    {s}
                  </li>
                ))}
              </ul>
            </article>
            </TiltCard>
          </li>
        ))}
      </ul>
    </section>
  );
}
