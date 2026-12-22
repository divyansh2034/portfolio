"use client";

import { useEffect, useState } from "react";

type NavLink = { label: string; href: string };

/**
 * Nav links that light up for the section you're reading. An IntersectionObserver watches a thin
 * band across the middle of the screen; whichever section crosses it is the current one.
 */
export function NavLinks({ links }: { links: NavLink[] }) {
  const [current, setCurrent] = useState("");

  useEffect(() => {
    const sections = links
      .map((l) => document.querySelector<HTMLElement>(l.href))
      .filter((s): s is HTMLElement => s !== null);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setCurrent(`#${e.target.id}`);
          else if (`#${e.target.id}` === links[0].href && e.boundingClientRect.top > 0) setCurrent(""); // back in the intro
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [links]);

  return (
    <ul className="flex items-center gap-1 text-sm text-muted">
      {links.map((l) => {
        const on = l.href === current;
        return (
          <li key={l.href} className={l.href === "#contact" ? "" : "hidden sm:block"}>
            <a
              href={l.href}
              data-cursor="hover"
              aria-current={on ? "location" : undefined}
              className={`relative rounded-full px-3 py-2 transition-colors hover:text-fg ${on ? "text-fg" : ""}`}
            >
              {l.label}
              <span
                aria-hidden
                className={`absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`}
              />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
