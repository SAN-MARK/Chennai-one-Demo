import { useCallback, useEffect, useRef, useState } from 'react';

export interface UserGpsCoords {
  lat: number;
  lng: number;
  accuracy: number;
  heading: number | null;
}

export type LocationStatus = 'idle' | 'locating' | 'active' | 'denied' | 'unavailable';

const STORAGE_KEY = 'chennai_one_gps_enabled';

export function useUserLocation() {
  const [coords, setCoords] = useState<UserGpsCoords | null>(null);
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const handlePosition = useCallback((pos: GeolocationPosition) => {
    setCoords({
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: Math.round(pos.coords.accuracy || 0),
      heading: pos.coords.heading ?? null,
    });
    setStatus('active');
    setErrorMessage(null);
    setLastUpdated(Date.now());
  }, []);

  const handleError = useCallback((err: GeolocationPositionError) => {
    if (err.code === err.PERMISSION_DENIED) {
      setStatus('denied');
      setErrorMessage('Location permission denied. Allow GPS in your browser or pick a stop manually.');
    } else if (err.code === err.POSITION_UNAVAILABLE) {
      setStatus('unavailable');
      setErrorMessage('GPS signal unavailable right now. Select a nearby stop manually.');
    } else {
      setStatus('unavailable');
      setErrorMessage('Location request timed out. Tap to retry GPS.');
    }
  }, []);

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable');
      setErrorMessage('This browser does not support GPS location.');
      return;
    }

    setStatus('locating');
    setErrorMessage(null);
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // ignore storage errors
    }

    stopTracking();

    navigator.geolocation.getCurrentPosition(handlePosition, handleError, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 12000,
    });

    watchIdRef.current = navigator.geolocation.watchPosition(handlePosition, handleError, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 15000,
    });
  }, [handleError, handlePosition, stopTracking]);

  // Auto-resume if user previously enabled GPS
  useEffect(() => {
    let previouslyEnabled = false;
    try {
      previouslyEnabled = localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      previouslyEnabled = false;
    }
    if (previouslyEnabled) {
      requestLocation();
    }
    return () => {
      stopTracking();
    };
  }, [requestLocation, stopTracking]);

  return {
    coords,
    status,
    errorMessage,
    lastUpdated,
    requestLocation,
    stopTracking,
  };
}
