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
  return `${gmd.toFixed(3)} kg/dia`;
}
