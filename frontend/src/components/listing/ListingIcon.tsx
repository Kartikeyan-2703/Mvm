const paths = {
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  file: 'M14 3H5v18h14V8l-5-5v5h5M9 12h6m-6 4h4',
  measure: 'M3 15 15 3l6 6L9 21ZM7 11l3 3m0-6 2 2m1-5 3 3',
  seat: 'M5 12V6q0-3 3-3h8q3 0 3 3v6M5 19v2m14-2v2M3 11q-2 0-2 2l2 6h18l2-6q0-2-2-2t-3 4H6q-1-4-3-4Z',
  truck:
    'M2 17V5h13v12H8m7-9h4l3 5v4h-1m-6 0h2M2 17h2m0 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0m13 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-2-4h7',
  income: 'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 10a8 3 0 0 0 16 0M4 14a8 3 0 0 0 16 0',
  customers:
    'M3 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M6 6.5a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M16 3.5a3.5 3.5 0 0 1 0 6.5m1 3a5 5 0 0 1 4 5v2',
  calendar:
    'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 14h.1M12 14h.1M16 14h.1M8 17h.1M12 17h.1',
  shield: 'M12 2q4 3 8 3v6q0 7-8 11-8-4-8-11V5q4 0 8-3ZM8.5 12l2.5 2.5 5-5',
  person: 'M4 21v-2q0-5 8-5t8 5v2M8 6.5a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  phone: 'M4 3h4l2 5-2.5 2.5q2 4 6 6L16 14l5 2v4q0 2-4 1C10 19 5 14 3 7q-1-4 1-4Z',
  chat: 'M3 21l1.3-4.5a9.4 9.4 0 1 1 3.4 3.3ZM8 8l2 2-1 1q1 3 4 4l1-1 2 2q-1 2-5-1t-3-7Z',
  mail: 'M3 5h18v14H3ZM3 6l9 7 9-7',
  tools: 'M14 3a6 6 0 0 0-5 8L3 17a2.8 2.8 0 0 0 4 4l6-6a6 6 0 0 0 8-7l-4 4-5-5 4-4Z',
  photo: 'M3 4h18v16H3ZM3 17l6-6 4 4 3-3 5 5M15 8h.1',
};
export function ListingIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
