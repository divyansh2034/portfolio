type Props = { index: string; eyebrow: string; title: string; id?: string };

export function SectionHeading({ index, eyebrow, title, id }: Props) {
  return (
    <header data-reveal className="mb-12 md:mb-16">
      <p className="mb-4 font-display text-xs uppercase tracking-[0.25em] text-muted">
        <span className="text-accent">{index}</span> · {eyebrow}
      </p>
      <h2 id={id} className="font-display text-4xl font-medium tracking-tight text-balance md:text-6xl">
        {title}
      </h2>
    </header>
  );
}
