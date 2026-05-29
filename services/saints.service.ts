type OldDatasetShape = Record<string, Record<string, string[]>>;
type NewDatasetShape = Record<string, Array<[string, string] | string | string[]>>;
type SaintsDataset = OldDatasetShape | NewDatasetShape;

function loadDataset(): SaintsDataset {
  // Using require keeps it compatible with Expo without relying on TS json module settings.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-var-requires
  const data = require('@/assets/data/saints.json') as unknown;
  return (data ?? {}) as SaintsDataset;
}

const DATASET = loadDataset();

function parseMonthDay(dateIso: string): { month: number; day: number } | null {
  // Expected: YYYY-MM-DD
  if (dateIso.length < 10) return null;
  const month = Number(dateIso.slice(5, 7));
  const day = Number(dateIso.slice(8, 10));
  if (!Number.isFinite(month) || !Number.isFinite(day)) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  return { month, day };
}

export function getSaintsForDate(dateIso: string): string[] {
  const md = parseMonthDay(dateIso);
  if (!md) return [];

  const monthKey = String(md.month);
  const monthValue = (DATASET as unknown as Record<string, unknown>)[monthKey];

  // New shape: month => array indexed by (day - 1), entries like ["Basile", "Saint"]
  if (Array.isArray(monthValue)) {
    const entry = monthValue[md.day - 1] as unknown;
    if (!entry) return [];

    // Entry could be a tuple [name, prefix] or an array of tuples.
    if (Array.isArray(entry)) {
      // Tuple: ["Basile","Saint"] => return ["Basile"]
      if (typeof entry[0] === 'string' && typeof entry[1] === 'string' && entry.length >= 2) {
        const name = entry[0].trim();
        return name ? [name] : [];
      }

      // Array of strings => return all strings (names)
      if (entry.every((v) => typeof v === 'string')) {
        return (entry as string[]).map((s) => s.trim()).filter(Boolean);
      }

      // Array of tuples => return names
      const names = (entry as unknown[])
        .map((v) => (Array.isArray(v) && typeof v[0] === 'string' ? v[0].trim() : null))
        .filter((v): v is string => !!v);
      return names;
    }

    if (typeof entry === 'string') {
      const name = entry.trim();
      return name ? [name] : [];
    }

    return [];
  }

  // Old shape: month => { day => ["Saint ...", ...] }
  if (monthValue && typeof monthValue === 'object') {
    const dayKey = String(md.day);
    const raw = (monthValue as Record<string, unknown>)[dayKey];
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s): s is string => typeof s === 'string')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return [];
}

export function getSaintOfTheDay(dateIso: string): string | null {
  const saints = getSaintsForDate(dateIso);
  return saints[0] ?? null;
}
