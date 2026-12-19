import type { LandmarkId } from '../../../../shared/citiesData';

interface LandmarkIconProps {
  landmarkId: LandmarkId;
  active?: boolean;
  className?: string;
}

/**
 * Clean, BookMyShow-inspired architectural line-art SVGs themed in Moveon palette.
 */
export function CityLandmarkIcon({ landmarkId, active = false, className = 'w-10 h-10' }: LandmarkIconProps) {
  const strokeColor = active ? '#174C3C' : '#434844';
  const fillAccent = active ? '#C6FCE6' : '#F3F1EB';

  switch (landmarkId) {
    case 'chennai':
      // Temple Gopuram silhouette
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M8 40H40" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M12 40V32H36V40" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M15 32V25H33V32" stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M18 25V18H30V25" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M21 18L24 10L27 18H21Z" stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M21 40V34C21 32.8 22.3 32 24 32C25.7 32 27 32.8 27 34V40" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M22 10H26" stroke="#F28C45" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'mumbai':
      // Gateway of India
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M7 40H41" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M11 40V22H37V40" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M19 40V29C19 26 21.2 24 24 24C26.8 24 29 26 29 29V40" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M14 22V17H34V22" stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M21 17C21 13.5 22.5 11.5 24 10C25.5 11.5 27 13.5 27 17" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" />
          <path d="M12 17V13M36 17V13" stroke="#F28C45" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'delhi':
      // India Gate arch
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M8 40H40" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M13 40V18H35V40" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M19 40V27C19 24.2 21.2 22 24 22C26.8 22 29 24.2 29 27V40" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M11 18H37V14H11V18Z" stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M17 14V11H31V14" stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="24" cy="16" r="1" fill="#F28C45" />
        </svg>
      );

    case 'bengaluru':
      // Vidhana Soudha dome & pillars
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M7 40H41" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <rect x="10" y="25" width="28" height="15" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" />
          <path d="M15 25V40M20 25V40M28 25V40M33 25V40" stroke={strokeColor} strokeWidth="1.5" />
          <path d="M16 25V20H32V25" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M19 20C19 15.5 21.2 13 24 11C26.8 13 29 15.5 29 20" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M24 8V11" stroke="#F28C45" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'hyderabad':
      // Charminar twin minarets & central arch
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M8 40H40" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M12 40V14L14 10L16 14V40" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M32 40V14L34 10L36 14V40" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M16 40V23H32V40" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M20 40V31C20 28.8 21.8 27 24 27C26.2 27 28 28.8 28 31V40" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M19 23V19H29V23" stroke="#F28C45" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );

    case 'coimbatore':
      // Hills + industrial/heritage clock tower
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M7 40H41" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M8 38C12 31 15 29 19 33" stroke={strokeColor} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M29 33C33 29 36 31 40 38" stroke={strokeColor} strokeWidth="1.6" strokeLinecap="round" />
          <rect x="19" y="16" width="10" height="24" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" />
          <path d="M18 16L24 9L30 16H18Z" stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="24" cy="23" r="3" fill="#FFFFFF" stroke="#F28C45" strokeWidth="1.8" />
        </svg>
      );

    case 'madurai':
      // Meenakshi dual gopuram towers
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M8 40H40" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M11 40L14 14H20L23 40" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M25 40L28 14H34L37 40" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M13 24H21M27 24H35" stroke={strokeColor} strokeWidth="1.6" />
          <path d="M14 31H20M28 31H34" stroke={strokeColor} strokeWidth="1.6" />
          <path d="M15 11H19M29 11H33" stroke="#F28C45" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'pune':
      // Shaniwar Wada fortification wall & bastion
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M7 40H41" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M11 40V20L15 20V16H19V20H29V16H33V20L37 20V40" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M20 40V29C20 26.5 21.8 25 24 25C26.2 25 28 26.5 28 29V40" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M14 27H16M32 27H34" stroke="#F28C45" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'ahmedabad':
      // Sidi Saiyyed lattice arch
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M8 40H40" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <rect x="11" y="16" width="26" height="24" rx="2" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" />
          <path d="M16 40V27C16 22.5 19.6 19 24 19C28.4 19 32 22.5 32 27V40" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M24 20V38" stroke={strokeColor} strokeWidth="1.5" />
          <path d="M24 28C21 26 19 25 18 23M24 28C27 26 29 25 30 23" stroke="#F28C45" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'kochi':
      // Chinese fishing net + waterfront
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M8 38C12 36 16 40 20 38C24 36 28 40 32 38C36 36 39 38 41 38" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M14 38L24 14L34 26" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 14L19 29H32L24 14Z" fill={fillAccent} stroke={strokeColor} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="35" cy="14" r="3" fill="#F28C45" />
        </svg>
      );

    default:
      // Generic clean skyline fallback for non-preset Indian cities
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M8 40H40" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <rect x="12" y="21" width="10" height="19" fill={fillAccent} stroke={strokeColor} strokeWidth="1.8" />
          <rect x="24" y="13" width="12" height="27" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M16 26H18M16 31H18M28 19H32M28 24H32M28 29H32" stroke="#F28C45" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}
