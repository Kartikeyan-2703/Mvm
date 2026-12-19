import { createContext, useContext } from 'react';

export interface SelectCityOptions {
  stateName?: string;
  showLoader?: boolean;
}

export interface LocationContextValue {
  selectedCity: string;
  selectedState: string;
  selectCity: (cityName: string, options?: SelectCityOptions) => void;
  detectUserLocation: () => Promise<void>;
  isDetectingLocation: boolean;
  geoError: string | null;
  clearGeoError: () => void;
  isLocationModalOpen: boolean;
  openLocationModal: () => void;
  closeLocationModal: () => void;
  isTruckLoading: boolean;
}

export const LocationContext = createContext<LocationContextValue | undefined>(undefined);

export function useLocationContext(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationContext must be used inside a LocationProvider.');
  }
  return ctx;
}
