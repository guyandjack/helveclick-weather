import { fetchJson } from '@/services/http';
import type { Locality } from '@/types/locality';
import { classifyLocalityType } from '@/services/locality.service';

type OpenMeteoGeocodingResponse = {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    elevation?: number;
    feature_code?: string;
    country?: string;
    admin1?: string;
    timezone?: string;
    population?: number;
  }>;
};

export async function searchLocalities(params: {
  query: string;
  count?: number;
  language?: string;
}): Promise<Locality[]> {
  const query = params.query.trim();
  if (!query) return [];

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', query);
  url.searchParams.set('count', String(params.count ?? 10));
  url.searchParams.set('language', params.language ?? 'fr');
  url.searchParams.set('format', 'json');

  const data = await fetchJson<OpenMeteoGeocodingResponse>(url.toString());
  const results = Array.isArray(data.results) ? data.results : [];

  return results
    .filter((r) => typeof r.name === 'string' && typeof r.latitude === 'number' && typeof r.longitude === 'number')
    .map((r): Locality => {
      const locality: Locality = {
        id: String(r.id),
        name: r.name,
        latitude: r.latitude,
        longitude: r.longitude,
        country: r.country,
        admin1: r.admin1,
        timezone: r.timezone,
        elevationMeters: typeof r.elevation === 'number' ? r.elevation : undefined,
        population: typeof r.population === 'number' ? r.population : undefined,
        source: 'geocoding',
      };
      return { ...locality, type: classifyLocalityType(locality) };
    });
}
