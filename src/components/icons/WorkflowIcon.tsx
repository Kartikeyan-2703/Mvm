const truck = (
  <>
    <path d="M6 39V13h26v26H16m16-18h7l6 10v8h-3m-8 0h-2M5 39h3" />
    <path d="M36 25v6h8" />
    <circle cx="12" cy="39" r="4" /><circle cx="38" cy="39" r="4" />
  </>
);

const symbols = {
  explore: (
    <>
      <rect x="4" y="9" width="36" height="29" rx="2.5" />
      <path d="M4 16h36" />
      <path d="M8 12.5h.1m3 0h.1m3 0h.1" strokeWidth="2" />
      <g transform="translate(10 17) scale(.4)" strokeWidth="3">{truck}</g>
      <g stroke="#32823b" strokeWidth="2.6">
        <circle cx="38" cy="31" r="6" fill="#eef5de" />
        <path d="m42.5 35.5 4 4" />
      </g>
    </>
  ),
  enquire: (
    <>
      <rect x="7" y="10" width="33" height="30" rx="3" />
      <path d="M7 18h33M15 7v6m17-6v6" />
      <path d="M15 25h.1m8 0h.1m8 0h.1M15 32h.1m8 0h.1" stroke="#6ba846" strokeWidth="3.5" />
      <circle cx="36" cy="34" r="8" fill="#eef5de" />
      <path d="m32.5 34 2.5 2.5 4.5-5" stroke="#32823b" />
    </>
  ),
  launch: (
    <>
      <path d="M6 36H3V10h30l7 8h-5m0 0h5l6 10v8h-4m-8 0H14" />
      <path d="M35 18v9h10M7 19v9h20v-9M6 19l2-5h18l2 5q-2 4-5.5 0-3 4-5.5 0-3 4-5.5 0Q8 23 6 19Z" />
      <path d="M12 15l-.5 4M17 15v4m5-4 .5 4" stroke="#6ba846" />
      <circle cx="10" cy="36" r="4" /><circle cx="38" cy="36" r="4" />
    </>
  ),
  savings: (
    <>
      <path d="M14 15Q5 18 5 27H2m3 0q0 6 5 10v5h6l1-4h11l1 4h6l1-7 4-4h5v-8h-5q-1-4-5-6" />
      <circle cx="24" cy="13" r="10" fill="#f8faf0" stroke="#35863b" />
      <path d="M21 9h6m-6 3h6m-5-3q7 5-1 5l5 4" strokeWidth="1.6" />
      <circle cx="33" cy="25" r="1" fill="currentColor" />
    </>
  ),
  verified: (
    <>
      <path d="M24 4Q16 9 7 10v12q0 14 17 22 17-8 17-22V10Q32 9 24 4Z" />
      <path d="m16 23 6 6 10-11" />
    </>
  ),
  calendar: (
    <>
      <rect x="7" y="9" width="34" height="33" rx="4" />
      <path d="M7 18h34M15 5v8m18-8v8" />
      <path d="M16 26h.1m8 0h.1m8 0h.1M16 34h.1m8 0h.1" stroke="#478c38" strokeWidth="4" />
    </>
  ),
  truck,
};

export function WorkflowIcon({ name }: { name: keyof typeof symbols }) {
  const isStep = name === 'explore' || name === 'enquire' || name === 'launch';
  return (
    <svg
      aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor"
      strokeWidth={isStep ? 2 : 3.2} strokeLinecap="round" strokeLinejoin="round"
      className={isStep ? 'w-[74%]' : 'w-[64%]'}
    >
      {symbols[name]}
    </svg>
  );
}
