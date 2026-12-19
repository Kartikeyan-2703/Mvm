import { useEffect, useState } from 'react';
import { useLocationContext } from '../context/locationContextStore';

function FoodTruckOverlayContent({ city }: { city: string }) {
  const [statusMessage, setStatusMessage] = useState('Updating available vehicles...');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStatusMessage('Almost ready...');
    }, 200);
    return () => window.clearTimeout(timer);
  }, [city]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Finding rentals in ${city}`}
      className="fixed inset-0 z-50 bg-[#141816]/60 backdrop-blur-[1px] flex flex-col items-center justify-center px-6 text-center"
    >
      {/* Existing Moveon Food Truck Illustration with subtle horizontal glide */}
      <div className="relative w-56 sm:w-64 flex flex-col items-center">
        <div className="mvm-truck-drive">
          <svg viewBox="0 0 180 96" className="w-44 sm:w-48 h-24 overflow-visible" aria-hidden="true">
            {/* Roof vent & chimney */}
            <rect x="48" y="21" width="10" height="6" rx="1.5" fill="#202522" />
            <rect x="80" y="22" width="24" height="5" rx="2" fill="#1B4F3F" />

            {/* Main kitchen body */}
            <rect
              x="22"
              y="27"
              width="96"
              height="46"
              rx="7"
              fill="#174C3C"
              stroke="#FFFFFF"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />

            {/* Serving window hatch */}
            <rect x="34" y="36" width="56" height="22" rx="3" fill="#F8F6F0" />
            {/* Awning stripes */}
            <path d="M31 33H93L89 41H35L31 33Z" fill="#F28C45" />
            <path d="M43 33L45 41M55 33L56 41M67 33L67 41M79 33L78 41" stroke="#FFFFFF" strokeWidth="2" opacity="0.85" />
            {/* Counter shelf */}
            <rect x="32" y="58" width="60" height="3.5" rx="1.5" fill="#F28C45" />

            {/* Moveon M emblem on rear panel */}
            <path
              d="M99 56V43L104.5 47.5L110 43V56"
              stroke="#C6FCE6"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Truck cab */}
            <path
              d="M118 35H142C147.2 35 151.6 38.4 153.1 43.4L158 59.5C158.6 61.4 159 63.4 159 65.4V68C159 70.8 156.8 73 154 73H118V35Z"
              fill="#1B4F3F"
              stroke="#FFFFFF"
              strokeOpacity="0.2"
              strokeWidth="1.2"
            />
            {/* Windshield */}
            <path d="M123 40H139.5C142.8 40 145.6 42.1 146.6 45.2L149.8 55H123V40Z" fill="#C6FCE6" />
            {/* Headlight */}
            <rect x="155" y="61" width="4" height="5" rx="1.5" fill="#F28C45" />
            {/* Bumper */}
            <rect x="18" y="69" width="144" height="5" rx="2.5" fill="#202522" />

            {/* Front & rear spinning wheels */}
            <g className="mvm-wheel-spin" style={{ transformOrigin: '50px 75px' }}>
              <circle cx="50" cy="75" r="11" fill="#202522" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="50" cy="75" r="4.5" fill="#F8F6F0" />
              <path d="M50 67V83M42 75H58" stroke="#737874" strokeWidth="1.5" />
            </g>
            <g className="mvm-wheel-spin" style={{ transformOrigin: '136px 75px' }}>
              <circle cx="136" cy="75" r="11" fill="#202522" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="136" cy="75" r="4.5" fill="#F8F6F0" />
              <path d="M136 67V83M128 75H144" stroke="#737874" strokeWidth="1.5" />
            </g>
          </svg>
        </div>

        {/* Minimal moving road line directly under the wheels */}
        <div className="w-full h-[2px] -mt-1.5 overflow-hidden rounded-full bg-surface/20" aria-hidden="true">
          <div className="mvm-road-dashes w-[200%] h-full" />
        </div>
      </div>

      {/* Dynamic location-based text directly beneath the animation (no card/container) */}
      <div className="mt-4 flex flex-col items-center gap-1">
        <p className="font-headline text-title-lg sm:text-headline-md text-surface tracking-tight">
          Finding rentals in {city}
        </p>
        <p className="font-body text-body-md text-surface/85">
          {statusMessage}
        </p>
      </div>
    </div>
  );
}

/**
 * Full-viewport overlay shown only when the user manually switches
 * or detects their location.
 */
export function FoodTruckLoader() {
  const { isTruckLoading, selectedCity } = useLocationContext();

  if (!isTruckLoading) return null;

  return <FoodTruckOverlayContent key={selectedCity} city={selectedCity} />;
}
