import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_CITY, findPopularCityConfig, normalizeCitySelection } from '../../../shared/citiesData';
import { findNearestIndianCity } from '../services/locationService';
import { LocationContext, type SelectCityOptions } from './locationContextStore';

const SELECTED_CITY_KEY = 'mvm_selected_city';
const SELECTED_STATE_KEY = 'mvm_selected_state';
const GEO_PROMPTED_KEY = 'mvm_geo_prompted';
const TRUCK_LOADER_DURATION_MS = 450;

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restrictions safely
  }
}

function getInitialCity(): string {
  const saved = readStorage(SELECTED_CITY_KEY);
  if (saved && saved.trim().length > 0) {
    return normalizeCitySelection(saved);
  }
  return DEFAULT_CITY;
}

function getInitialState(cityName: string): string {
  const savedState = readStorage(SELECTED_STATE_KEY);
  if (savedState && savedState.trim().length > 0) {
    return savedState;
  }
  return findPopularCityConfig(cityName)?.state ?? '';
}

function getGeolocationErrorMessage(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return 'Location access was denied. Please choose your city manually below.';
    case err.POSITION_UNAVAILABLE:
      return 'Location details are temporarily unavailable. Please search for your city below.';
    case err.TIMEOUT:
      return 'Location request timed out. Please try again or pick your city below.';
    default:
      return 'Unable to detect your location right now. Please pick your city below.';
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [selectedCity, setSelectedCity] = useState<string>(getInitialCity);
  const [selectedState, setSelectedState] = useState<string>(() => getInitialState(getInitialCity()));
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isTruckLoading, setIsTruckLoading] = useState(false);

  const loaderTimerRef = useRef<number | null>(null);

  const triggerTruckLoader = useCallback(() => {
    if (loaderTimerRef.current !== null) {
      window.clearTimeout(loaderTimerRef.current);
    }
    setIsTruckLoading(true);
    loaderTimerRef.current = window.setTimeout(() => {
      setIsTruckLoading(false);
      loaderTimerRef.current = null;
    }, TRUCK_LOADER_DURATION_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (loaderTimerRef.current !== null) {
        window.clearTimeout(loaderTimerRef.current);
      }
    };
  }, []);

  const applySelectedCity = useCallback(
    (cityName: string, options?: SelectCityOptions) => {
      const normalized = normalizeCitySelection(cityName);
      if (!normalized) return;

      const popularMatch = findPopularCityConfig(normalized);
      const nextState = options?.stateName ?? popularMatch?.state ?? '';

      setSelectedCity(normalized);
      setSelectedState(nextState);
      writeStorage(SELECTED_CITY_KEY, normalized);
      writeStorage(SELECTED_STATE_KEY, nextState);
      setGeoError(null);

      if (options?.showLoader !== false) {
        triggerTruckLoader();
      }
    },
    [triggerTruckLoader],
  );

  // Automatic geolocation permission request ONLY on first visit (never repeats once prompted)
  useEffect(() => {
    const alreadyPrompted = readStorage(GEO_PROMPTED_KEY);
    if (alreadyPrompted === 'true') return;

    writeStorage(GEO_PROMPTED_KEY, 'true');

    const hasSavedCity = Boolean(readStorage(SELECTED_CITY_KEY));
    if (hasSavedCity || typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return;
    }

    let cancelled = false;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (cancelled) return;
        try {
          const detected = await findNearestIndianCity(
            position.coords.latitude,
            position.coords.longitude,
          );
          if (!cancelled && detected.city) {
            setSelectedCity(detected.city);
            setSelectedState(detected.stateName);
            writeStorage(SELECTED_CITY_KEY, detected.city);
            writeStorage(SELECTED_STATE_KEY, detected.stateName);
          }
        } catch {
          // Preserve default Chennai on error
        }
      },
      () => {
        // Silently preserve default Chennai on first-visit permission denial/timeout
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 600000 },
    );

    return () => {
      cancelled = true;
    };
  }, []);

  const detectUserLocation = useCallback(async () => {
    writeStorage(GEO_PROMPTED_KEY, 'true');
    setGeoError(null);

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoError('Browser geolocation is not supported on this device. Please search for your city below.');
      return;
    }

    setIsDetectingLocation(true);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 300000,
        });
      });

      const resolved = await findNearestIndianCity(
        position.coords.latitude,
        position.coords.longitude,
      );
      applySelectedCity(resolved.city, { stateName: resolved.stateName, showLoader: true });
      setIsLocationModalOpen(false);
    } catch (err) {
      if (err && typeof err === 'object' && 'code' in err) {
        setGeoError(getGeolocationErrorMessage(err as GeolocationPositionError));
      } else {
        setGeoError('Could not detect your location right now. Please select a city below.');
      }
    } finally {
      setIsDetectingLocation(false);
    }
  }, [applySelectedCity]);

  const openLocationModal = useCallback(() => {
    setGeoError(null);
    setIsLocationModalOpen(true);
  }, []);

  const closeLocationModal = useCallback(() => {
    setIsLocationModalOpen(false);
  }, []);

  const clearGeoError = useCallback(() => {
    setGeoError(null);
  }, []);

  return (
    <LocationContext.Provider
      value={{
        selectedCity,
        selectedState,
        selectCity: applySelectedCity,
        detectUserLocation,
        isDetectingLocation,
        geoError,
        clearGeoError,
        isLocationModalOpen,
        openLocationModal,
        closeLocationModal,
        isTruckLoading,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}
