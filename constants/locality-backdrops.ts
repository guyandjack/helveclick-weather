import type { LocalityType } from '@/types/locality';
import type { LocalityBackdropDefinition } from '@/types/locality-backdrop';

type LocalityBackdropVariants = Partial<Record<'day' | 'night', LocalityBackdropDefinition>>;

/**
 * Registry for locality backdrops.
 *
 * The goal is to let us plug new SVG/PNG/WebP assets later without refactoring UI code.
 * For now it is intentionally empty (returns `null`), so the app keeps working without assets.
 */
const BACKDROPS: Partial<Record<LocalityType, LocalityBackdropVariants>> = {
  city: {},
  mountain: {},
  countryside: {},
  lake: {},
  seaside: {},
};

export function getLocalityBackdrop(params: {
  localityType: LocalityType | undefined;
  isDay: boolean;
}): LocalityBackdropDefinition | null {
  const type = params.localityType;
  if (!type) return null;

  const variants = BACKDROPS[type];
  if (!variants) return null;

  const key: 'day' | 'night' = params.isDay ? 'day' : 'night';
  return variants[key] ?? null;
}

