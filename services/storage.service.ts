import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Locality } from '@/types/locality';
import type { Forecast } from '@/types/weather';

const STORAGE_VERSION = 1;

const Keys = {
  favorites: `favorites:v${STORAGE_VERSION}`,
  recents: `recents:v${STORAGE_VERSION}`,
  lastLocality: `lastLocality:v${STORAGE_VERSION}`,
  forecastCache: `forecastCache:v${STORAGE_VERSION}`,
} as const;

type ForecastCacheEntry = {
  localityId: string;
  forecast: Forecast;
};

type ForecastCache = Record<string, ForecastCacheEntry>;

function safeJsonParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function getFavorites(): Promise<Locality[]> {
  const raw = await AsyncStorage.getItem(Keys.favorites);
  const parsed = safeJsonParse<Locality[]>(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export async function setFavorites(favorites: Locality[]): Promise<void> {
  await AsyncStorage.setItem(Keys.favorites, JSON.stringify(favorites));
}

export async function getRecents(): Promise<Locality[]> {
  const raw = await AsyncStorage.getItem(Keys.recents);
  const parsed = safeJsonParse<Locality[]>(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export async function setRecents(recents: Locality[]): Promise<void> {
  await AsyncStorage.setItem(Keys.recents, JSON.stringify(recents));
}

export async function getLastLocality(): Promise<Locality | null> {
  const raw = await AsyncStorage.getItem(Keys.lastLocality);
  const parsed = safeJsonParse<Locality>(raw);
  if (!parsed || typeof parsed !== 'object') return null;
  if (typeof (parsed as Locality).id !== 'string') return null;
  return parsed;
}

export async function setLastLocality(locality: Locality | null): Promise<void> {
  if (!locality) {
    await AsyncStorage.removeItem(Keys.lastLocality);
    return;
  }
  await AsyncStorage.setItem(Keys.lastLocality, JSON.stringify(locality));
}

export async function getCachedForecast(localityId: string): Promise<Forecast | null> {
  const raw = await AsyncStorage.getItem(Keys.forecastCache);
  const parsed = safeJsonParse<ForecastCache>(raw);
  const entry = parsed?.[localityId];
  if (!entry || typeof entry !== 'object') return null;
  if (!entry.forecast || typeof entry.forecast !== 'object') return null;
  return entry.forecast;
}

export function isForecastFresh(forecast: Forecast, ttlMs: number): boolean {
  const fetchedAt = typeof forecast.fetchedAtMs === 'number' ? forecast.fetchedAtMs : 0;
  if (!Number.isFinite(fetchedAt) || fetchedAt <= 0) return false;
  return Date.now() - fetchedAt <= ttlMs;
}

export async function setCachedForecast(localityId: string, forecast: Forecast): Promise<void> {
  const raw = await AsyncStorage.getItem(Keys.forecastCache);
  const parsed = safeJsonParse<ForecastCache>(raw) ?? {};
  parsed[localityId] = { localityId, forecast };
  // Prevent unbounded growth (simple LRU-ish by fetchedAtMs).
  const entries = Object.entries(parsed);
  if (entries.length > 20) {
    entries
      .sort(([, a], [, b]) => (b.forecast.fetchedAtMs ?? 0) - (a.forecast.fetchedAtMs ?? 0))
      .slice(20)
      .forEach(([key]) => {
        delete parsed[key];
      });
  }
  await AsyncStorage.setItem(Keys.forecastCache, JSON.stringify(parsed));
}
