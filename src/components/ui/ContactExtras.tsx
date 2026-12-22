"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy } from "@/components/ui/Icons";

/** Copies the email address and says so for a moment. */
export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked (permissions, old browser): the email is right there to select.
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      data-cursor="hover"
      aria-label={copied ? "Email copied" : "Copy email address"}
      className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
    >
      {copied ? <Check width={14} height={14} /> : <Copy width={14} height={14} />}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
});

/** Re-render once a minute, on the minute. */
function subscribe(onChange: () => void) {
  let interval: ReturnType<typeof setInterval> | undefined;
  const timeout = setTimeout(() => {
    onChange();
    interval = setInterval(onChange, 60_000);
  }, 60_000 - (Date.now() % 60_000));
  return () => {
    clearTimeout(timeout);
    clearInterval(interval);
  };
}

/**
 * "4:12 PM in Bengaluru", so someone abroad knows when a reply is likely.
 * useSyncExternalStore with an empty server value: the time is only rendered in the browser,
 * so the static HTML (built hours earlier) never shows a stale time or a hydration mismatch.
 */
export function LocalTime({ city }: { city: string }) {
  const time = useSyncExternalStore(
    subscribe,
    () => timeFormat.format(new Date()),
    () => "",
  );
  if (!time) return null;
  return (
    <p className="flex items-center gap-2 text-sm text-muted">
      <span className="size-1.5 rounded-full bg-accent shadow-[0_0_0_4px_rgb(200_255_60/0.15)]" />
      {time} in {city}
    </p>
  );
}
