import { profile } from "@/data/profile";
import { Button } from "@/components/ui/Button";
import { Download, GitHub, LinkedIn, Mail, Phone } from "@/components/ui/Icons";
import { CopyEmail, LocalTime } from "@/components/ui/ContactExtras";

/**
 * The phone number is NOT in the repo (it's public on GitHub): it's read at build time from the
 * CONTACT_PHONE environment variable, set in Vercel. Unset = no phone shown.
 */
const PHONE = process.env.CONTACT_PHONE?.trim() ?? "";

/** Which commit this build is, for the footer (Vercel sets this; empty locally). */
const COMMIT = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "";
const BUILT = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const SOURCE = "https://github.com/divyansh2034/portfolio";

export function Contact() {
  const { contact } = profile;
  return (
    <section
      id="contact"
      data-section="contact"
      aria-labelledby="contact-title"
      className="mx-auto flex min-h-[80dvh] max-w-6xl flex-col justify-center px-6 py-28"
    >
      <p className="mb-6 font-display text-xs uppercase tracking-[0.25em] text-muted">
        <span className="text-accent">05</span> · Contact
      </p>
      <h2
        data-reveal
        id="contact-title"
        className="max-w-3xl font-display text-5xl leading-[1] font-medium tracking-tight text-balance md:text-7xl"
      >
        Let&apos;s build something people use<span className="text-accent">.</span>
      </h2>
      <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-3">
        <a
          href={`mailto:${contact.email}`}
          data-cursor="hover"
          className="w-fit font-display text-xl text-muted underline decoration-line underline-offset-8 transition-colors hover:text-accent hover:decoration-accent md:text-3xl"
        >
          {contact.email}
        </a>
        <CopyEmail email={contact.email} />
      </div>
      {PHONE && (
        <a
          href={`tel:${PHONE.replace(/[^+\d]/g, "")}`}
          data-cursor="hover"
          className="mt-4 flex w-fit items-center gap-2 font-display text-lg text-muted transition-colors hover:text-accent md:text-xl"
        >
          <Phone />
          {PHONE}
        </a>
      )}
      <div className="mt-5">
        <LocalTime city={profile.location} />
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Button variant="primary" href={`mailto:${contact.email}`} icon={<Mail />}>
          Email me
        </Button>
        <Button href={contact.linkedin} target="_blank" rel="noreferrer" icon={<LinkedIn />}>
          LinkedIn
        </Button>
        <Button href={contact.github} target="_blank" rel="noreferrer" icon={<GitHub />}>
          GitHub
        </Button>
        {profile.resume.available && (
          <Button href={profile.resume.href} download icon={<Download />}>
            Download resume
          </Button>
        )}
      </div>
      <footer className="mt-auto flex flex-col justify-between gap-2 border-t border-line pt-8 text-xs text-muted sm:flex-row">
        <span>
          © {profile.name} ·{" "}
          {COMMIT && (
            <>
              <a
                href={`${SOURCE}/commit/${COMMIT}`}
                target="_blank"
                rel="noreferrer"
                className="font-mono underline decoration-line underline-offset-4 hover:text-fg"
              >
                {COMMIT}
              </a>{" "}
              ·{" "}
            </>
          )}
          built {BUILT} ·{" "}
          <a href={SOURCE} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-fg">
            View source
          </a>
        </span>
        <span>
          Built with Next.js, React Three Fiber and GSAP. 3D body and animations by{" "}
          <a
            href="https://quaternius.com/packs/universalbasecharacters.html"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-line underline-offset-4 hover:text-fg"
          >
            Quaternius
          </a>{" "}
          (CC0).
        </span>
      </footer>
    </section>
  );
}
