import { profile } from "@/data/profile";
import { Button } from "@/components/ui/Button";
import { ArrowUpRight, Download, GitHub } from "@/components/ui/Icons";
import { HeroLoader } from "@/components/ui/HeroLoader";
import { MotionToggle } from "@/components/ui/MotionToggle";
import { CARD_TIMES } from "@/lib/introTimes";

/** Chapter ticks on the progress rail: where each highlight card appears. */
const CHAPTER_AT = CARD_TIMES.map(([inAt]) => inAt);

/** Where each highlight card floats in (desktop). On phones they all appear in the same spot, one at a time. */
const CARD_SPOT = ["md:right-[7%] md:top-[24%]", "md:right-[9%] md:top-[52%]", "md:left-[7%] md:top-[38%]"];

/**
 * A tall section whose content is pinned (sticky) while you scroll through it. The 3D scene
 * (fixed canvas behind the page) plays its camera path over this scroll distance, and the
 * highlight cards fade in and out on the way (see ScrollReveal). With reduced motion, or on a
 * device without a GPU (`static-hero:` variant, see globals.css), it's a normal one-screen hero
 * with the cards shown underneath.
 */
export function Hero() {
  return (
    <section
      id="top"
      data-section="hero"
      aria-labelledby="hero-title"
      className="relative h-[500vh] static-hero:h-auto"
    >
      <div className="sticky top-0 h-dvh overflow-hidden static-hero:relative static-hero:h-auto static-hero:min-h-dvh static-hero:overflow-visible">
        <HeroLoader />
        <MotionToggle />

        <div className="mx-auto flex h-full max-w-6xl flex-col justify-end px-6 pb-16 md:justify-center md:pb-0 static-hero:pt-28">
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
            className="static-hero:mt-12 static-hero:grid static-hero:gap-4 static-hero:pb-16 md:static-hero:max-w-2xl md:static-hero:grid-cols-3"
          >
            {profile.highlights.map((h, i) => (
              <li
                key={h.label}
                data-intro-card
                className={`invisible absolute inset-x-6 bottom-20 rounded-2xl border border-line bg-surface/85 p-5 opacity-0 md:inset-x-auto md:bottom-auto md:w-80 ${CARD_SPOT[i]} static-hero:visible static-hero:static md:static-hero:w-auto static-hero:p-4 static-hero:text-sm static-hero:opacity-100`}
              >
                <p className="flex justify-between font-display text-xs uppercase tracking-[0.2em] text-accent">
                  {h.label}
                  <span aria-hidden className="text-muted static-hero:hidden">
                    {String(i + 1).padStart(2, "0")} / {String(profile.highlights.length).padStart(2, "0")}
                  </span>
                </p>
                <p className="mt-2 text-pretty text-fg">{h.text}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* How far through the intro you are, with a tick per chapter: people stay when they can see the end. */}
        <div
          aria-hidden
          className="absolute top-1/2 right-6 hidden h-44 w-px -translate-y-1/2 bg-line md:block md:static-hero:hidden"
        >
          <div data-intro="progress" className="h-full w-full origin-top scale-y-0 bg-accent" />
          {CHAPTER_AT.map((at) => (
            <span
              key={at}
              className="absolute -left-[3px] size-[7px] rounded-full border border-accent/60 bg-bg"
              style={{ top: `${at * 100}%` }}
            />
          ))}
        </div>

        {/* Key for the GPS trail drawn on the floor (three/Trail.tsx). Appears with the Kalman chapter. */}
        <div
          aria-hidden
          data-intro="legend"
          className="invisible absolute inset-x-4 top-32 flex justify-center gap-4 font-display text-[10px] tracking-[0.18em] text-muted uppercase opacity-0 md:inset-x-auto md:top-auto md:bottom-7 md:left-8 md:gap-6 md:text-[11px] static-hero:hidden"
        >
          <span className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-fg" /> Raw GPS
          </span>
          <span className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-[#ff5f57]" /> Rejected jump
          </span>
          <span className="flex items-center gap-2">
            <span className="h-[3px] w-4 rounded-full bg-accent" /> Kalman filter
          </span>
        </div>

        <a
          href="#about"
          data-intro="skip"
          className="absolute top-20 right-4 z-10 rounded-full border border-line bg-surface/80 px-4 py-2 font-display text-[11px] tracking-[0.2em] text-muted uppercase transition-colors hover:border-accent/50 hover:text-fg md:top-auto md:right-6 md:bottom-6 static-hero:hidden"
        >
          Skip intro ↓
        </a>

        <p
          data-intro="hint"
          aria-hidden
          className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 font-display text-[11px] uppercase tracking-[0.3em] text-muted md:block md:static-hero:hidden"
        >
          Scroll
        </p>
      </div>
    </section>
  );
}
