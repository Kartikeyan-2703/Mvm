const accent = '#B9F58C';

const illustrations = {
  rentals: (
    <>
      <path d="M4.5 18H2V5a1 1 0 0 1 1-1h11v14H9m5-10h4.5l3.5 5v5h-1.5m-4.5 0h-2" />
      <path stroke={accent} d="M5 8h6v4H5zM4.5 12h7" />
      <circle cx="6.75" cy="18" r="2.25" />
      <circle cx="18.25" cy="18" r="2.25" />
    </>
  ),
  builds: (
    <>
      <path stroke={accent} fill={accent} fillOpacity=".18" d="m12 3 10 5-10 5L2 8z" />
      <path d="m2 12 10 5 10-5M2 16l10 5 10-5" />
    </>
  ),
  team: (
    <>
      <circle cx="9" cy="8" r="3.75" />
      <path d="M2 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
      <path stroke={accent} d="M15.5 4.5a3.75 3.75 0 0 1 0 7M17.5 14a5 5 0 0 1 4.5 5v1" />
    </>
  ),
  contact: (
    <>
      <path stroke={accent} d="m3 6.5 7.8 6a2 2 0 0 0 2.4 0l7.8-6" />
      <rect x="2" y="5" width="20" height="14" rx="2.5" />
    </>
  ),
};

export function HeroNavIcon({ name }: { name: keyof typeof illustrations }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      {illustrations[name]}
    </svg>
  );
}
