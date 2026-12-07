/** Hairline, small index label ("N°01") and a large serif title. */
export function SectionHeading({ eyebrow, title, as: Title = 'h2', children }) {
  return (
    <header className="border-t border-gold/60 pt-5">
      {eyebrow && <p className="label mb-3 text-gold-ink">{eyebrow}</p>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Title className="text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">{title}</Title>
        {children}
      </div>
    </header>
  );
}
