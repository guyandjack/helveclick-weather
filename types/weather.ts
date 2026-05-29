export type WeatherType = 'sunny' | 'cloudy' | 'rain' | 'snow' | 'thunderstorm';

export type CurrentWeather = {
  time: string;
  temperatureC: number;
  apparentTemperatureC: number;
  cloudCoverPercent: number;
  windSpeedKmh: number;
  windGustsKmh: number;
  precipitationProbabilityPercent: number | null;
  uvIndex: number | null;
  weatherCode: number;
  weatherType: WeatherType;
  isDay: boolean | null;
};

export type HourlyWeatherPoint = {
  time: string;
  temperatureC: number;
  apparentTemperatureC: number | null;
  cloudCoverPercent: number | null;
  precipitationProbabilityPercent: number | null;
  precipitationMm: number | null;
  uvIndex: number | null;
  windSpeedKmh: number | null;
  windGustsKmh: number | null;
  weatherCode: number;
  weatherType: WeatherType;
};

export type DailyWeatherPoint = {
  date: string;
  sunrise: string | null;
  sunset: string | null;
  minTemperatureC: number;
  maxTemperatureC: number;
  uvIndexMax: number | null;
  weatherCode: number;
  weatherType: WeatherType;
};

export type Forecast = {
  latitude: number;
  longitude: number;
  timezone: string;
  fetchedAtMs: number;
  current: CurrentWeather;
  hourly: HourlyWeatherPoint[];
  daily: DailyWeatherPoint[];
};
