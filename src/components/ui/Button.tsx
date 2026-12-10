import type { ComponentProps, ReactNode } from "react";

type Props = ComponentProps<"a"> & {
  variant?: "primary" | "ghost";
  icon?: ReactNode;
};

/** A link styled as a button. Every CTA on this site navigates, so it's always an <a>. */
export function Button({ variant = "ghost", icon, className = "", children, ...rest }: Props) {
  const styles =
    variant === "primary"
      ? "bg-accent text-accent-ink hover:bg-white"
      : "border border-line text-fg hover:border-accent hover:text-accent";
  return (
    <a
      data-cursor="hover"
      className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium transition-colors duration-200 ${styles} ${className}`}
      {...rest}
    >
      {children}
      {icon}
    </a>
  );
}
