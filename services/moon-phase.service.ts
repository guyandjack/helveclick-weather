type MoonPhase =
  | 'new'
  | 'waxingCrescent'
  | 'firstQuarter'
  | 'waxingGibbous'
  | 'full'
  | 'waningGibbous'
  | 'lastQuarter'
  | 'waningCrescent';

type MoonPhaseInfo = {
  phase: MoonPhase;
  labelFr: string;
  icon: string;
};

const SYNODIC_MONTH_DAYS = 29.530588853;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Reference new moon: 2000-01-06 18:14 UTC (approx).
const REFERENCE_NEW_MOON_UTC_MS = Date.UTC(2000, 0, 6, 18, 14, 0, 0);

function normalizeUtcNoon(dateIso: string): number | null {
  // Expected YYYY-MM-DD; pick noon to avoid timezone drift.
  if (dateIso.length < 10) return null;
  const y = Number(dateIso.slice(0, 4));
  const m = Number(dateIso.slice(5, 7));
  const d = Number(dateIso.slice(8, 10));
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  return Date.UTC(y, m - 1, d, 12, 0, 0, 0);
}

export function getMoonPhaseForDate(dateIso: string): MoonPhaseInfo | null {
  const utcMs = normalizeUtcNoon(dateIso);
  if (utcMs == null) return null;

  let daysSince = (utcMs - REFERENCE_NEW_MOON_UTC_MS) / MS_PER_DAY;
  // modulo that works for negatives as well
  daysSince = ((daysSince % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS;

  const phaseIndex = (Math.floor((daysSince / SYNODIC_MONTH_DAYS) * 8 + 0.5) % 8) as number;

  switch (phaseIndex) {
    case 0:
      return { phase: 'new', labelFr: 'Nouvelle lune', icon: '🌑' };
    case 1:
      return { phase: 'waxingCrescent', labelFr: 'Premier croissant', icon: '🌒' };
    case 2:
      return { phase: 'firstQuarter', labelFr: 'Premier quartier', icon: '🌓' };
    case 3:
      return { phase: 'waxingGibbous', labelFr: 'Gibbeuse croissante', icon: '🌔' };
    case 4:
      return { phase: 'full', labelFr: 'Pleine lune', icon: '🌕' };
    case 5:
      return { phase: 'waningGibbous', labelFr: 'Gibbeuse décroissante', icon: '🌖' };
    case 6:
      return { phase: 'lastQuarter', labelFr: 'Dernier quartier', icon: '🌗' };
    case 7:
      return { phase: 'waningCrescent', labelFr: 'Dernier croissant', icon: '🌘' };
    default:
      return null;
  }
}

