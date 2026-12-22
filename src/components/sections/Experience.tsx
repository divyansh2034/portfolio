import { profile, type Job } from "@/data/profile";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ExperienceStory } from "./ExperienceStory";

/** Jobs whose bullets have phone screens are told as a scroll story; the rest stay a plain card. */
const isStory = (job: Job) => job.points.some((p) => p.scene);

export function Experience() {
  return (
    <section
      id="experience"
      data-section="experience"
      aria-labelledby="experience-title"
      className="mx-auto max-w-6xl px-6 py-28 md:py-40"
    >
      <SectionHeading id="experience-title" index="02" eyebrow="Experience" title="Where I've worked" />
      {profile.experience.filter(isStory).map((job) => (
        <ExperienceStory key={job.org} job={job} />
      ))}
      <div className="mt-24 md:mt-32 md:w-3/5">
        <ol className="relative space-y-10 border-l border-line pl-8">
          {profile.experience.filter((job) => !isStory(job)).map((job) => (
            <li key={job.org} data-reveal className="relative">
              <span
                aria-hidden
                className="absolute top-2 -left-[37px] size-2.5 rounded-full bg-accent shadow-[0_0_0_6px_rgb(200_255_60/0.12)]"
              />
              <article className="rounded-2xl border border-line bg-surface/85 p-6 md:p-8">
                <header className="mb-5">
                  <h3 className="font-display text-2xl font-medium tracking-tight">{job.org}</h3>
                  <p className="text-sm text-muted">{job.location}</p>
                  <ul className="mt-4 space-y-1.5">
                    {job.roles.map((r) => (
                      <li key={r.title} className="flex flex-col gap-x-4 sm:flex-row sm:justify-between">
                        <span className="text-fg">{r.title}</span>
                        <span className="shrink-0 font-display text-sm text-muted tabular-nums">
                          {r.start} – {r.end}
                        </span>
                      </li>
                    ))}
                  </ul>
                </header>
                <ul className="space-y-3 text-muted">
                  {job.points.map((p) => (
                    <li key={p.text} className="flex gap-3">
                      <span aria-hidden className="mt-2.5 h-px w-3 shrink-0 bg-accent" />
                      <span className="text-pretty">{p.text}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
