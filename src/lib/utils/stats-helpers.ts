// Typed helpers extracted from /api/dashboard/stats. Pure functions over the
// rows Drizzle returns — no DB access here, so they're trivially unit-testable
// and keep the route handler focused on querying + assembling the response.
//
// neon-http returns numeric/avg columns as STRINGS (or null), hence the
// `string | null` shapes and the parseFloat guards.

// ─── Reproduction stats ─────────────────────────────────────────────────────

export interface ReproductionStats {
  pregnancyRate: number | null;
  avgIEPDays: number | null;
  avgIPPDays: number | null;
}

/** A parto event row: {bovineEarTag, date}. Used to compute IEP intervals. */
export interface PartoEventRow {
  bovineEarTag: string;
  date: Date | string;
}

/** First-parto + birth row, used to compute IPP (age at first calving). */
export interface PartoWithBirthRow {
  bovineEarTag: string;
  partoDate: Date | string;
  dateOfBirth: Date | string | null;
}

/**
 * Pregnancy rate = positive diagnoses / inseminations, as a percentage.
 * Both counts MUST already be scoped to active bovines (see route). Returns
 * null when there are no inseminations.
 */
export function pregnancyRate(
  inseminationCount: number,
  positiveCount: number,
): number | null {
  if (inseminationCount <= 0) return null;
  return Number(((positiveCount / inseminationCount) * 100).toFixed(1));
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Average calving interval (IEP) in days: the mean gap between consecutive
 * parto events of the same cow. Returns null when no cow has ≥2 partos.
 */
export function avgIEPDays(partoEvents: PartoEventRow[]): number | null {
  const perEarTag: Record<string, Date[]> = {};
  for (const e of partoEvents) {
    (perEarTag[e.bovineEarTag] ??= []).push(new Date(e.date));
  }

  const intervals: number[] = [];
  for (const dates of Object.values(perEarTag)) {
    dates.sort((a, b) => a.getTime() - b.getTime());
    for (let i = 1; i < dates.length; i++) {
      intervals.push(Math.round((dates[i].getTime() - dates[i - 1].getTime()) / MS_PER_DAY));
    }
  }

  if (intervals.length === 0) return null;
  return Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length);
}

/**
 * Average age at first calving (IPP) in days: mean of (first parto − birth)
 * across cows that have both a parto and a birth date. Returns null when none.
 */
export function avgIPPDays(partoWithBirth: PartoWithBirthRow[]): number | null {
  const firstByEarTag: Record<string, { partoDate: Date; dateOfBirth: Date | null }> = {};
  for (const r of partoWithBirth) {
    if (!firstByEarTag[r.bovineEarTag]) {
      firstByEarTag[r.bovineEarTag] = {
        partoDate: new Date(r.partoDate),
        dateOfBirth: r.dateOfBirth ? new Date(r.dateOfBirth) : null,
      };
    }
  }

  const ippDays: number[] = [];
  for (const v of Object.values(firstByEarTag)) {
    if (v.dateOfBirth && v.partoDate > v.dateOfBirth) {
      ippDays.push(Math.round((v.partoDate.getTime() - v.dateOfBirth.getTime()) / MS_PER_DAY));
    }
  }

  if (ippDays.length === 0) return null;
  return Math.round(ippDays.reduce((a, b) => a + b, 0) / ippDays.length);
}

// ─── Predictive calving ─────────────────────────────────────────────────────

export const GESTATION_DAYS = 280;

export interface InseminationEventRow {
  earTag: string;
  date: Date | string;
  eventType: string;
  bovineName: string | null;
  bovineBreed: string | null;
}

export interface PredictedCalving {
  bovineEarTag: string;
  bovineName: string | null;
  bovineBreed: string | null;
  eventDate: Date | string;
  eventType: string;
  expectedBirthDate: string;
  daysUntilBirth: number;
}

/**
 * From insemination/monta events (already filtered to the calving window by the
 * query) plus all parto events, project the next calving per cow. Takes the
 * most-recent insemination per cow and skips cows that have already calved
 * after it. Result is sorted by soonest expected birth.
 */
export function predictCalvings(
  inseminationEvents: InseminationEventRow[],
  partoEvents: PartoEventRow[],
  today: Date,
): PredictedCalving[] {
  const partoByEarTag: Record<string, Date[]> = {};
  for (const e of partoEvents) {
    (partoByEarTag[e.bovineEarTag] ??= []).push(new Date(e.date));
  }

  // Most-recent insemination first so the first one seen per cow wins.
  const sorted = [...inseminationEvents].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  const seen = new Set<string>();
  const predicted: PredictedCalving[] = [];

  for (const event of sorted) {
    if (seen.has(event.earTag)) continue;
    seen.add(event.earTag);

    const inseminDate = new Date(event.date);
    const expectedBirth = new Date(inseminDate.getTime() + GESTATION_DAYS * MS_PER_DAY);

    // Skip cows that already calved after this insemination.
    const partos = partoByEarTag[event.earTag] || [];
    if (partos.some((p) => p > inseminDate)) continue;

    predicted.push({
      bovineEarTag: event.earTag,
      bovineName: event.bovineName ?? null,
      bovineBreed: event.bovineBreed ?? null,
      eventDate: event.date,
      eventType: event.eventType,
      expectedBirthDate: expectedBirth.toISOString().split('T')[0],
      daysUntilBirth: Math.round((expectedBirth.getTime() - today.getTime()) / MS_PER_DAY),
    });
  }

  predicted.sort((a, b) => a.daysUntilBirth - b.daysUntilBirth);
  return predicted;
}

// ─── Breed GMD ──────────────────────────────────────────────────────────────

export interface BreedWeighingRow {
  bovineEarTag: string;
  breed: string | null;
  date: Date | string;
  weightKG: number;
}

export interface BreedGMD {
  breed: string;
  avgGMD: number;
}

/**
 * Average daily gain (GMD) per breed: for each animal with ≥2 weighings,
 * (lastWeight − firstWeight) / days, then averaged within each breed. Input
 * rows must be ordered by (earTag, date asc). Sorted by avgGMD desc.
 */
export function breedGMD(weighings: BreedWeighingRow[]): BreedGMD[] {
  const perBovine: Record<string, { breed: string; entries: Array<{ date: Date; weight: number }> }> = {};
  for (const w of weighings) {
    if (!w.breed) continue;
    if (!perBovine[w.bovineEarTag]) {
      perBovine[w.bovineEarTag] = { breed: w.breed, entries: [] };
    }
    perBovine[w.bovineEarTag].entries.push({ date: new Date(w.date), weight: w.weightKG });
  }

  const gmdsByBreed: Record<string, number[]> = {};
  for (const { breed, entries } of Object.values(perBovine)) {
    if (entries.length < 2) continue;
    const first = entries[0];
    const last = entries[entries.length - 1];
    const days = (last.date.getTime() - first.date.getTime()) / MS_PER_DAY;
    if (days <= 0) continue;
    (gmdsByBreed[breed] ??= []).push((last.weight - first.weight) / days);
  }

  return Object.entries(gmdsByBreed)
    .map(([breed, gmds]) => ({
      breed,
      avgGMD: Number((gmds.reduce((a, b) => a + b, 0) / gmds.length).toFixed(3)),
    }))
    .sort((a, b) => b.avgGMD - a.avgGMD);
}
