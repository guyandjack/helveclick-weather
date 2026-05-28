import type { WeatherType } from '@/types/weather';

export function weatherTypeFromWmoCode(code: number): WeatherType {
  // Open-Meteo uses WMO weather interpretation codes.
  // We intentionally keep a simplified mapping for MVP visuals.
  if (code === 0) return 'sunny';

  // Thunderstorm
  if (code === 95 || code === 96 || code === 99) return 'thunderstorm';

  // Snow (including snow showers)
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';

  // Rain / drizzle / freezing rain (including rain showers)
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    code === 56 ||
    code === 57 ||
    code === 66 ||
    code === 67
  ) {
    return 'rain';
  }

  // Everything else (clouds, fog, etc.)
  return 'cloudy';
}

export function weatherLabelFr(weatherType: WeatherType): string {
  switch (weatherType) {
    case 'sunny':
      return 'Ensoleillé';
    case 'cloudy':
      return 'Nuageux';
    case 'rain':
      return 'Pluie';
    case 'snow':
      return 'Neige';
    case 'thunderstorm':
      return 'Orage';
  }
}

