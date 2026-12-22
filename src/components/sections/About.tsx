import { profile } from "@/data/profile";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function About() {
  const { education, achievements } = profile;
  return (
    <section
      id="about"
      data-section="about"
      aria-labelledby="about-title"
      className="mx-auto max-w-6xl px-6 py-28 md:py-40"
    >
      <div className="md:w-3/5">
        <SectionHeading id="about-title" index="01" eyebrow="About" title="Hi, I'm Divyansh." />
        <div data-reveal className="space-y-5 text-lg text-pretty text-muted md:text-xl">
          {/* Each word lights up as its line scrolls up the screen (CSS scroll-driven animation, see .lit-word). */}
          {profile.about.map((line) => (
            <p key={line}>
              {line.split(" ").map((word, i) => (
                <span key={i} className="lit-word">
                  {word}{" "}
                </span>
              ))}
            </p>
          ))}
        </div>

        <dl data-reveal className="mt-14 grid gap-8 border-t border-line pt-8 sm:grid-cols-2">
          <div>
            <dt className="mb-2 font-display text-xs uppercase tracking-[0.2em] text-muted">Education</dt>
            <dd className="text-fg">
              {education.degree}
              <br />
              <span className="text-muted">
                {education.school} · {education.years} · {education.grade}
              </span>
            </dd>
          </div>
          <div>
            <dt className="mb-2 font-display text-xs uppercase tracking-[0.2em] text-muted">Achievements</dt>
            {achievements.map((a) => (
              <dd key={a} className="text-fg">
                {a}
              </dd>
            ))}
          </div>
        </dl>
      </div>
    </section>
  );
}
