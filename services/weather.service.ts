import { fetchJson } from '@/services/http';
import { weatherTypeFromWmoCode } from '@/utils/weather-code';
import { AppError } from '@/types/errors';
import type { Forecast } from '@/types/weather';

type OpenMeteoForecastResponse = {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    weather_code: number;
    cloud_cover: number;
    wind_speed_10m: number;
    wind_gusts_10m: number;
    is_day?: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability?: number[];
    uv_index?: number[];
    wind_speed_10m?: number[];
    weather_code: number[];
  };
  daily?: {
    time: string[];
    sunrise?: string[];
    sunset?: string[];
    temperature_2m_min: number[];
    temperature_2m_max: number[];
    weather_code: number[];
  };
};

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function findIndexOfTime(times: string[], target: string): number {
  const exact = times.indexOf(target);
  if (exact >= 0) return exact;
  // Fallback: match on date+hour (e.g. "2026-05-28T14")
  const prefix = target.slice(0, 13);
  return times.findIndex((t) => t.slice(0, 13) === prefix);
}

export async function getForecastForCoordinates(params: {
  latitude: number;
  longitude: number;
  timezone?: string;
}): Promise<Forecast> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(params.latitude));
  url.searchParams.set('longitude', String(params.longitude));
  url.searchParams.set('timezone', params.timezone ?? 'auto');

  // Note: We keep the variable set MVP-friendly but complete enough for the UI spec.
  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'apparent_temperature',
      'weather_code',
      'cloud_cover',
      'wind_speed_10m',
      'wind_gusts_10m',
      'is_day',
    ].join(',')
  );
  url.searchParams.set(
    'hourly',
    ['temperature_2m', 'precipitation_probability', 'uv_index', 'wind_speed_10m', 'weather_code'].join(',')
  );
  url.searchParams.set(
    'daily',
    ['temperature_2m_min', 'temperature_2m_max', 'sunrise', 'sunset', 'weather_code'].join(',')
  );

  const data = await fetchJson<OpenMeteoForecastResponse>(url.toString());
  if (!data.current || !data.hourly || !data.daily) {
    throw new AppError('INVALID_RESPONSE', 'Réponse Open-Meteo incomplète (current/hourly/daily manquants).');
  }

  const current = data.current;
  const hourly = data.hourly;
  const daily = data.daily;

  const nowIndex = findIndexOfTime(hourly.time, current.time);

  const currentPrecipProb =
    nowIndex >= 0 ? numberOrNull(hourly.precipitation_probability?.[nowIndex]) : null;
  const currentUvIndex = nowIndex >= 0 ? numberOrNull(hourly.uv_index?.[nowIndex]) : null;

  const forecast: Forecast = {
    latitude: data.latitude,
    longitude: data.longitude,
    timezone: data.timezone,
    fetchedAtMs: Date.now(),
    current: {
      time: current.time,
      temperatureC: current.temperature_2m,
      apparentTemperatureC: current.apparent_temperature,
      cloudCoverPercent: current.cloud_cover,
      windSpeedKmh: current.wind_speed_10m,
      windGustsKmh: current.wind_gusts_10m,
      precipitationProbabilityPercent: currentPrecipProb,
      uvIndex: currentUvIndex,
      weatherCode: current.weather_code,
      weatherType: weatherTypeFromWmoCode(current.weather_code),
      isDay: typeof current.is_day === 'number' ? current.is_day === 1 : null,
    },
    hourly: hourly.time.map((time, index) => {
      const code = hourly.weather_code[index] ?? current.weather_code;
      return {
        time,
        temperatureC: hourly.temperature_2m[index] ?? current.temperature_2m,
        precipitationProbabilityPercent: numberOrNull(hourly.precipitation_probability?.[index]),
        windSpeedKmh: numberOrNull(hourly.wind_speed_10m?.[index]),
        weatherCode: code,
        weatherType: weatherTypeFromWmoCode(code),
      };
    }),
    daily: daily.time.map((date, index) => {
      const code = daily.weather_code[index] ?? current.weather_code;
      return {
        date,
        sunrise: daily.sunrise?.[index] ?? null,
        sunset: daily.sunset?.[index] ?? null,
        minTemperatureC: daily.temperature_2m_min[index] ?? current.temperature_2m,
        maxTemperatureC: daily.temperature_2m_max[index] ?? current.temperature_2m,
        weatherCode: code,
        weatherType: weatherTypeFromWmoCode(code),
      };
    }),
  };

  return forecast;
}
