import { profile } from "@/data/profile";
import { Button } from "@/components/ui/Button";
import { ArrowUpRight, Download, GitHub } from "@/components/ui/Icons";
import { HeroLoader } from "@/components/ui/HeroLoader";
import { MotionToggle } from "@/components/ui/MotionToggle";

/** Where each highlight card floats in (desktop). On phones they all appear in the same spot, one at a time. */
const CARD_SPOT = ["md:right-[7%] md:top-[24%]", "md:right-[9%] md:top-[52%]", "md:left-[7%] md:top-[38%]"];

/**
 * A tall section whose content is pinned (sticky) while you scroll through it. The 3D scene
 * (fixed canvas behind the page) plays its camera path over this scroll distance, and the
 * highlight cards fade in and out on the way (see ScrollReveal). With reduced motion it's a
 * normal one-screen hero with the cards shown underneath.
 */
export function Hero() {
  return (
    <section
      id="top"
      data-section="hero"
      aria-labelledby="hero-title"
      className="relative h-[600vh] motion-reduce:h-auto"
    >
      <div className="sticky top-0 h-dvh overflow-hidden motion-reduce:relative motion-reduce:h-auto motion-reduce:min-h-dvh motion-reduce:overflow-visible">
        <HeroLoader />
        <MotionToggle />

        <div className="mx-auto flex h-full max-w-6xl flex-col justify-end px-6 pb-16 md:justify-center md:pb-0 motion-reduce:pt-28">
          <div data-intro="title" className="relative z-10 max-w-xl">
            <p className="mb-6 font-display text-xs uppercase tracking-[0.25em] text-muted">
              {profile.role} · {profile.company} · {profile.location}
            </p>
            <h1
              id="hero-title"
              className="font-display text-5xl leading-[0.95] font-medium tracking-tight sm:text-6xl lg:text-8xl"
            >
              {profile.name.split(" ")[0]}
              <br />
              <span className="text-muted">{profile.name.split(" ").slice(1).join(" ")}</span>
              <span className="text-accent">.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-pretty text-muted md:text-xl">{profile.tagline}</p>

            <div className="mt-10 flex flex-wrap gap-3">
              {profile.resume.available && (
                <Button variant="primary" href={profile.resume.href} download icon={<Download />}>
                  Resume
                </Button>
              )}
              <Button
                variant={profile.resume.available ? "ghost" : "primary"}
                href={profile.contact.github}
                target="_blank"
                rel="noreferrer"
                icon={<GitHub />}
              >
                GitHub
              </Button>
              <Button href="#contact" icon={<ArrowUpRight />}>
                Contact
              </Button>
            </div>
          </div>

          <ul
            aria-label="Highlights"
            className="motion-reduce:mt-12 motion-reduce:grid motion-reduce:gap-4 motion-reduce:pb-16 md:motion-reduce:max-w-2xl md:motion-reduce:grid-cols-3"
          >
            {profile.highlights.map((h, i) => (
              <li
                key={h.label}
                data-intro-card
                className={`invisible absolute inset-x-6 bottom-20 rounded-2xl border border-line bg-surface/85 p-5 opacity-0 md:inset-x-auto md:bottom-auto md:w-80 ${CARD_SPOT[i]} motion-reduce:visible motion-reduce:static md:motion-reduce:w-auto motion-reduce:p-4 motion-reduce:text-sm motion-reduce:opacity-100`}
              >
                <p className="font-display text-xs uppercase tracking-[0.2em] text-accent">{h.label}</p>
                <p className="mt-2 text-pretty text-fg">{h.text}</p>
              </li>
            ))}
          </ul>
        </div>

        <p
          data-intro="hint"
          aria-hidden
          className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 font-display text-[11px] uppercase tracking-[0.3em] text-muted md:block md:motion-reduce:hidden"
        >
          Scroll
        </p>
      </div>
    </section>
  );
}
