import type { Locality, LocalityType } from '@/types/locality';

export function classifyLocalityType(locality: Locality): LocalityType {
  // MVP heuristic (no GIS):
  // - high altitude => mountain
  // - large population => city
  // - default => countryside
  //
  // "lake" and "seaside" require either GIS or curated datasets; we keep them for later.
  const elevation = locality.elevationMeters ?? null;
  if (typeof elevation === 'number' && elevation >= 800) return 'mountain';

  const population = locality.population ?? null;
  if (typeof population === 'number' && population >= 200_000) return 'city';

  return 'countryside';
}

