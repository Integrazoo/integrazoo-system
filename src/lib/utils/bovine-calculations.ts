import { differenceInDays, differenceInMonths } from 'date-fns';

export function computeAge(dob: Date | undefined | null): string {
  if (!dob) return 'Não informado';
  const now = new Date();
  const totalMonths = differenceInMonths(now, dob);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0 && months === 0) {
    const days = differenceInDays(now, dob);
    return `${days} dia${days !== 1 ? 's' : ''}`;
  }
  if (years === 0) return `${months} mês${months !== 1 ? 'es' : ''}`;
  if (months === 0) return `${years} ano${years !== 1 ? 's' : ''}`;
  return `${years}a ${months}m`;
}

/**
 * Sanity check for a new weighing against the most recent prior weighing.
 *
 * Flags a variation as "unusual" when it differs by more than `absKg`
 * (default 50kg) AND by more than `pct` (default 20%) of the previous weight.
 * Requiring both avoids false alarms on very young animals (small absolute
 * numbers) and on heavy animals (large numbers move a lot in kg terms).
 *
 * Returns `null` when there is no prior weight or the change is within range.
 */
export function checkWeightVariation(
  newWeightKG: number,
  previousWeightKG: number | null | undefined,
  opts: { absKg?: number; pct?: number } = {},
): { previous: number; next: number; deltaKg: number } | null {
  const absKg = opts.absKg ?? 50;
  const pct = opts.pct ?? 0.2;
  if (
    previousWeightKG == null ||
    !Number.isFinite(previousWeightKG) ||
    previousWeightKG <= 0 ||
    !Number.isFinite(newWeightKG)
  ) {
    return null;
  }
  const deltaKg = Math.abs(newWeightKG - previousWeightKG);
  const exceedsAbs = deltaKg > absKg;
  const exceedsPct = deltaKg / previousWeightKG > pct;
  if (exceedsAbs && exceedsPct) {
    return { previous: previousWeightKG, next: newWeightKG, deltaKg };
  }
  return null;
}

export function computeGMD(
  weighings: { date: Date | string; weightKG: number | null }[],
): string {
  if (weighings.length < 2) return 'N/A';
  const sorted = [...weighings].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const days = differenceInDays(new Date(last.date), new Date(first.date));
  if (days === 0) return 'N/A';
  const gmd = (Number(last.weightKG) - Number(first.weightKG)) / days;
  return `${gmd.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg/dia`;
}

// ─── Health reminders & withdrawal periods ───────────────────────────────────

export function atStartOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** The last day on which the product is still in carência (event date + withdrawalDays). */
export function withdrawalEndDate(
  eventDate: Date | string,
  withdrawalDays: number,
): Date {
  const end = atStartOfDay(new Date(eventDate));
  end.setDate(end.getDate() + withdrawalDays);
  return end;
}

/** Whole days from today until `date` (negative if in the past). */
export function daysUntil(date: Date | string, from: Date = new Date()): number {
  const target = atStartOfDay(new Date(date)).getTime();
  const base = atStartOfDay(from).getTime();
  return Math.round((target - base) / (1000 * 60 * 60 * 24));
}

/** True while the withdrawal period is still in effect (end date >= today). */
export function isWithdrawalActive(
  eventDate: Date | string,
  withdrawalDays: number | null | undefined,
  from: Date = new Date(),
): boolean {
  if (withdrawalDays == null || withdrawalDays <= 0) return false;
  return daysUntil(withdrawalEndDate(eventDate, withdrawalDays), from) >= 0;
}
