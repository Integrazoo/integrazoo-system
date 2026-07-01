// Withdrawal-period (carência) math, extracted so both the sanitary reminders
// endpoint and the disposal sale guard compute active withdrawals identically.
//
// An event is inside an active withdrawal when its date (normalized to
// start-of-day) plus `withdrawalDays` is still on or after `asOf`. Only events
// with a positive `withdrawalDays` count.

export interface WithdrawalEventInput {
  date: Date | string;
  withdrawalDays: number | null;
  productName?: string | null;
  eventType?: string | null;
}

export interface ActiveWithdrawal {
  withdrawalEndDate: Date; // start-of-day of event.date + withdrawalDays
  daysRemaining: number; // whole days from asOf (>= 0)
  productName: string | null;
  eventType: string | null;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** Returns a copy of `d` with the time zeroed to the start of that day. */
export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/**
 * Computes the events currently inside an active withdrawal period, relative to
 * `asOf` (defaults to now). Only events with `withdrawalDays != null && > 0`
 * whose withdrawal end date is on or after `asOf` are included. Mirrors the
 * math in the sanitary reminders endpoint.
 *
 * Results are sorted by `daysRemaining` DESCENDING (latest-ending first), so
 * the element at index 0 is the binding withdrawal.
 */
export function computeActiveWithdrawals(
  events: WithdrawalEventInput[],
  asOf: Date = new Date(),
): ActiveWithdrawal[] {
  const today = startOfDay(asOf);
  const active: ActiveWithdrawal[] = [];

  for (const event of events) {
    if (event.withdrawalDays == null || event.withdrawalDays <= 0) continue;

    const end = startOfDay(new Date(event.date));
    end.setDate(end.getDate() + event.withdrawalDays);
    const daysRemaining = Math.round((end.getTime() - today.getTime()) / MS_PER_DAY);

    if (daysRemaining >= 0) {
      active.push({
        withdrawalEndDate: end,
        daysRemaining,
        productName: event.productName ?? null,
        eventType: event.eventType ?? null,
      });
    }
  }

  // Latest-ending first, so [0] is the binding (most restrictive) withdrawal.
  active.sort((a, b) => b.daysRemaining - a.daysRemaining);
  return active;
}
