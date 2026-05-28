import * as Location from 'expo-location';

import { AppError } from '@/types/errors';

export type Coordinates = { latitude: number; longitude: number };

export async function ensureForegroundLocationPermission(): Promise<void> {
  const existing = await Location.getForegroundPermissionsAsync();
  if (existing.granted) return;

  const requested = await Location.requestForegroundPermissionsAsync();
  if (!requested.granted) {
    throw new AppError('PERMISSION_DENIED', 'Permission de localisation refusée');
  }
}

export async function getCurrentCoordinates(): Promise<Coordinates> {
  await ensureForegroundLocationPermission();
  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
}

export async function reverseGeocodeCityName(coordinates: Coordinates): Promise<string | null> {
  try {
    const results = await Location.reverseGeocodeAsync({
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    });
    const first = results[0];
    if (!first) return null;
    return first.city ?? first.subregion ?? first.region ?? null;
  } catch {
    return null;
  }
}

