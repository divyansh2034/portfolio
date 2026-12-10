import { profile } from "@/data/profile";
import { Button } from "@/components/ui/Button";
import { Download, GitHub, LinkedIn, Mail } from "@/components/ui/Icons";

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
        <span className="text-accent">06</span> · Contact
      </p>
      <h2
        data-reveal
        id="contact-title"
        className="max-w-3xl font-display text-5xl leading-[1] font-medium tracking-tight text-balance md:text-7xl"
      >
        Let&apos;s build something people use<span className="text-accent">.</span>
      </h2>
      <a
        href={`mailto:${contact.email}`}
        data-cursor="hover"
        className="mt-10 w-fit font-display text-xl text-muted underline decoration-line underline-offset-8 transition-colors hover:text-accent hover:decoration-accent md:text-3xl"
      >
        {contact.email}
      </a>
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
        <span>© {profile.name}</span>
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
