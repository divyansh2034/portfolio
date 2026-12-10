import { profile } from "@/data/profile";

const links = [
  { label: "About", href: "#about" },
  { label: "Experience", href: "#experience" },
  { label: "Projects", href: "#projects" },
  { label: "Contact", href: "#contact" },
];

export function Nav() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[70] rounded-full bg-accent px-4 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 top-0 z-50 border-b border-transparent bg-bg/85"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <a href="#top" data-cursor="hover" className="font-display text-sm font-medium tracking-tight">
            {profile.firstName}
            <span className="text-accent">.</span>
          </a>
          <ul className="flex items-center gap-1 text-sm text-muted">
            {links.map((l) => (
              <li key={l.href} className={l.href === "#contact" ? "" : "hidden sm:block"}>
                <a
                  href={l.href}
                  data-cursor="hover"
                  className="rounded-full px-3 py-2 transition-colors hover:text-fg"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </>
  );
}
