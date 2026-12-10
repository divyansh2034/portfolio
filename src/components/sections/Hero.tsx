import { profile } from "@/data/profile";
import { Button } from "@/components/ui/Button";
import { ArrowUpRight, Download, GitHub } from "@/components/ui/Icons";
import { HeroLoader } from "@/components/ui/HeroLoader";
import { MotionToggle } from "@/components/ui/MotionToggle";

export function Hero() {
  return (
    <section
      id="top"
      data-section="hero"
      aria-labelledby="hero-title"
      className="relative mx-auto grid min-h-dvh max-w-6xl grid-rows-[1fr_auto] px-6 pt-24 pb-12 md:grid-cols-2 md:grid-rows-1 md:items-center md:pt-16"
    >
      {/* Right column / top area stays empty: the 3D character (fixed canvas behind the page) stands here. */}
      <div className="relative order-first min-h-[42dvh] md:order-last md:h-[70dvh] md:min-h-0">
        <HeroLoader />
        <MotionToggle />
      </div>

      <div className="relative z-10">
        <p className="mb-6 font-display text-xs uppercase tracking-[0.25em] text-muted">
          {profile.role} · {profile.company} · {profile.location}
        </p>
        <h1
          id="hero-title"
          className="font-display text-5xl leading-[0.95] font-medium tracking-tight sm:text-6xl lg:text-7xl"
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
    </section>
  );
}
