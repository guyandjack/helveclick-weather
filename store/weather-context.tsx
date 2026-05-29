import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import * as Location from 'expo-location';

import { getCurrentCoordinatesWithAltitude, reverseGeocodeCityName } from '@/services/geolocation.service';
import { classifyLocalityType } from '@/services/locality.service';
import {
  getCachedForecast,
  getFavorites as loadFavoritesFromStorage,
  getLastLocality as loadLastLocalityFromStorage,
  getRecents as loadRecentsFromStorage,
  isForecastFresh,
  setCachedForecast,
  setFavorites as persistFavoritesToStorage,
  setLastLocality as persistLastLocalityToStorage,
  setRecents as persistRecentsToStorage,
} from '@/services/storage.service';
import { getForecastForCoordinates } from '@/services/weather.service';
import type { Locality } from '@/types/locality';
import { AppError } from '@/types/errors';
import type { Forecast } from '@/types/weather';

type WeatherStatus = 'idle' | 'loading' | 'ready' | 'error';

type WeatherContextValue = {
  isHydrated: boolean;
  status: WeatherStatus;
  error: AppError | null;
  activeLocality: Locality | null;
  forecast: Forecast | null;
  isForecastStale: boolean;

  favorites: Locality[];
  recents: Locality[];
  isFavorite: (localityId: string) => boolean;
  toggleFavorite: (locality: Locality) => void;
  removeFavorite: (localityId: string) => void;

  setActiveLocality: (locality: Locality) => Promise<void>;
  refresh: () => Promise<void>;
  loadCurrentLocation: () => Promise<void>;
};

const WeatherContext = createContext<WeatherContextValue | null>(null);

export function WeatherProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<WeatherStatus>('idle');
  const [error, setError] = useState<AppError | null>(null);
  const [activeLocality, setActiveLocalityState] = useState<Locality | null>(null);
  const [forecast, setForecast] = useState<Forecast | null>(null);

  const [favorites, setFavorites] = useState<Locality[]>([]);
  const [recents, setRecents] = useState<Locality[]>([]);

  const [hydrated, setHydrated] = useState(false);
  const [isForecastStale, setIsForecastStale] = useState(false);

  const forecastTtlMs = 45 * 60 * 1000;

  // Prevent race conditions when the user changes locality quickly or triggers refresh repeatedly.
  // Only the latest request is allowed to update the store.
  const requestIdRef = React.useRef(0);

  const isFavorite = useCallback(
    (localityId: string) => favorites.some((f) => f.id === localityId),
    [favorites]
  );

  const toggleFavorite = useCallback((locality: Locality) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === locality.id);
      if (exists) return prev.filter((f) => f.id !== locality.id);
      return [...prev, locality].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    });
  }, []);

  const removeFavorite = useCallback((localityId: string) => {
    setFavorites((prev) => prev.filter((f) => f.id !== localityId));
  }, []);

  const addToRecents = useCallback((locality: Locality) => {
    setRecents((prev) => {
      const without = prev.filter((r) => r.id !== locality.id);
      const next = [...without, locality].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      return next.slice(0, 20);
    });
  }, []);

  const loadForecastForLocality = useCallback(async (locality: Locality, options?: { force?: boolean }) => {
    const requestId = ++requestIdRef.current;
    setStatus('loading');
    setError(null);

    const cached = await getCachedForecast(locality.id);
    if (cached) {
      if (requestIdRef.current !== requestId) return;
      setActiveLocalityState(locality);
      setForecast(cached);
      setIsForecastStale(!isForecastFresh(cached, forecastTtlMs));
      setStatus('ready');
    }

    try {
      const force = options?.force === true;
      if (!force && cached && isForecastFresh(cached, forecastTtlMs)) {
        // Data is fresh enough; avoid hitting network aggressively on every navigation.
        return;
      }
      const nextForecast = await getForecastForCoordinates({
        latitude: locality.latitude,
        longitude: locality.longitude,
        timezone: locality.timezone,
      });
      if (requestIdRef.current !== requestId) return;
      setActiveLocalityState(locality);
      setForecast(nextForecast);
      setIsForecastStale(false);
      setStatus('ready');
      await setCachedForecast(locality.id, nextForecast);
    } catch (cause) {
      if (requestIdRef.current !== requestId) return;
      const appError = cause instanceof AppError ? cause : new AppError('UNKNOWN', 'Erreur inconnue', cause);
      setError(appError);
      // If we have cached data, keep UI usable. Otherwise, go to error state.
      setStatus(cached ? 'ready' : 'error');
    }
  }, [forecastTtlMs]);

  const setActiveLocality = useCallback(
    async (locality: Locality) => {
      addToRecents(locality);
      await persistLastLocalityToStorage(locality);
      await loadForecastForLocality(locality);
    },
    [addToRecents, loadForecastForLocality]
  );

  const refresh = useCallback(async () => {
    if (!activeLocality) return;
    // Force network refresh by invalidating stale state locally (TTL check happens in loader).
    setIsForecastStale(true);
    await loadForecastForLocality(activeLocality, { force: true });
  }, [activeLocality, loadForecastForLocality]);

  const loadCurrentLocation = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const coordinates = await getCurrentCoordinatesWithAltitude();
      const cityName = await reverseGeocodeCityName(coordinates);

      const locality: Locality = {
        id: `gps:${coordinates.latitude.toFixed(4)},${coordinates.longitude.toFixed(4)}`,
        name: cityName ?? 'Ma position',
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        elevationMeters: coordinates.altitudeMeters ?? undefined,
        source: 'gps',
      };
      locality.type = classifyLocalityType(locality);

      addToRecents(locality);
      await persistLastLocalityToStorage(locality);
      await loadForecastForLocality(locality);
    } catch (cause) {
      const appError = cause instanceof AppError ? cause : new AppError('UNKNOWN', 'Erreur inconnue', cause);
      setError(appError);
      setStatus('error');
    }
  }, [addToRecents, loadForecastForLocality]);

  // Hydrate persisted state (favorites, recents, last locality) once at startup.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [storedFavorites, storedRecents, storedLast] = await Promise.all([
          loadFavoritesFromStorage(),
          loadRecentsFromStorage(),
          loadLastLocalityFromStorage(),
        ]);
        if (cancelled) return;
        setFavorites(storedFavorites);
        setRecents(storedRecents);
        setHydrated(true);

        if (storedLast) {
          await loadForecastForLocality(storedLast);
        }
      } catch {
        if (cancelled) return;
        setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadForecastForLocality]);

  // Persist favorites/recents on change (after hydration).
  useEffect(() => {
    if (!hydrated) return;
    void persistFavoritesToStorage(favorites);
  }, [favorites, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void persistRecentsToStorage(recents);
  }, [recents, hydrated]);

  // "Landing logic" (partielle, sans persistance pour l’instant):
  // si la permission GPS est déjà accordée, on charge automatiquement la position courante.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!hydrated) return;
        if (activeLocality) return;
        const perm = await Location.getForegroundPermissionsAsync();
        if (cancelled) return;
        if (perm.granted && !activeLocality && status === 'idle') {
          await loadCurrentLocation();
        }
      } catch {
        // No-op: l’écran Today affichera une CTA / erreur au besoin.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeLocality, hydrated, status, loadCurrentLocation]);

  const value = useMemo<WeatherContextValue>(
    () => ({
      isHydrated: hydrated,
      status,
      error,
      activeLocality,
      forecast,
      favorites,
      recents,
      isForecastStale,
      isFavorite,
      toggleFavorite,
      removeFavorite,
      setActiveLocality,
      refresh,
      loadCurrentLocation,
    }),
    [
      hydrated,
      status,
      error,
      activeLocality,
      forecast,
      favorites,
      recents,
      isForecastStale,
      isFavorite,
      toggleFavorite,
      removeFavorite,
      setActiveLocality,
      refresh,
      loadCurrentLocation,
    ]
  );

  return <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>;
}

export function useWeather() {
  const ctx = useContext(WeatherContext);
  if (!ctx) throw new Error('useWeather must be used within WeatherProvider');
  return ctx;
}
