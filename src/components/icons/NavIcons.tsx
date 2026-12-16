interface NavIconProps {
  className?: string;
}

/**
 * Original colourful illustrated SVG icons inspired by warm tactile marketplace tabs.
 */
export function ExploreRentalsIcon({ className = 'w-7 h-7' }: NavIconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Truck cabin + body */}
      <rect x="3" y="9" width="19" height="14" rx="3" fill="#174C3C" />
      <path d="M22 13H26.4C27.5 13 28.4 13.7 28.7 14.8L29.6 18.2C29.8 18.8 29.9 19.5 29.9 20.1V21.5C29.9 22.3 29.2 23 28.4 23H22V13Z" fill="#1B6B54" />
      {/* Serving window & awning */}
      <rect x="6" y="12" width="13" height="6.5" rx="1.5" fill="#F8F6F0" />
      <path d="M5 9.5H20L19 13H6L5 9.5Z" fill="#F28C45" />
      <path d="M23.5 14.5H26.7L27.7 18H23.5V14.5Z" fill="#C6FCE6" />
      {/* Wheels */}
      <circle cx="9.5" cy="23.5" r="3" fill="#202522" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="9.5" cy="23.5" r="1" fill="#F28C45" />
      <circle cx="24.5" cy="23.5" r="3" fill="#202522" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="24.5" cy="23.5" r="1" fill="#F28C45" />
    </svg>
  );
}

export function AboutUsIcon({ className = 'w-7 h-7' }: NavIconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Shield crest representing Moveon fabrication + heritage */}
      <path
        d="M16 3.5L26.5 7.5V15.4C26.5 21.6 22 26.8 16 28.8C10 26.8 5.5 21.6 5.5 15.4V7.5L16 3.5Z"
        fill="#174C3C"
      />
      <path
        d="M16 6L24 9.1V15.3C24 20.2 20.5 24.3 16 26C11.5 24.3 8 20.2 8 15.3V9.1L16 6Z"
        fill="#C6FCE6"
      />
      {/* Stylized M peak */}
      <path
        d="M11 20V13.2L15.8 17L20.8 13.2V20"
        stroke="#174C3C"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23.5" cy="8.5" r="3.2" fill="#F28C45" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  );
}

export function ContactUsIcon({ className = 'w-7 h-7' }: NavIconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Back warm orange chat bubble */}
      <rect x="11" y="5" width="17" height="13" rx="4" fill="#F28C45" />
      <path d="M24 16.5L27 20.5L20.5 17.5" fill="#F28C45" />
      {/* Front Moveon green chat bubble */}
      <rect x="4" y="10" width="18" height="13.5" rx="4.5" fill="#174C3C" />
      <path d="M7.5 22L4.8 26.5L11.2 23.2" fill="#174C3C" />
      {/* Message dots */}
      <circle cx="9.5" cy="16.8" r="1.4" fill="#C6FCE6" />
      <circle cx="13" cy="16.8" r="1.4" fill="#F8F6F0" />
      <circle cx="16.5" cy="16.8" r="1.4" fill="#C6FCE6" />
    </svg>
  );
}
