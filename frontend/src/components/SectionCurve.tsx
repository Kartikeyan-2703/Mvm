/** Mirror the cream arc for the lower edge of a green section. */
export function SectionCurve({ inverted = false }: { inverted?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none block h-[clamp(14px,3.6vw,60px)] w-full fill-surface-low"
      viewBox="0 0 1000 100"
      preserveAspectRatio="none"
    >
      <path d="M0 0H1000Q500 200 0 0Z" transform={inverted ? 'translate(0 100) scale(1 -1)' : undefined} />
    </svg>
  );
}
