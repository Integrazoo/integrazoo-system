import { NextResponse } from 'next/server';
import { db } from '@/db';
import { healthEvent, bovine } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { computeActiveWithdrawals } from '@/lib/utils/withdrawal';

// Returns, for the session user:
//  - upcoming: health events whose nextDueDate is overdue or within the next 30 days
//  - withdrawals: events still inside an active withdrawal period (date + withdrawalDays >= today)
export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const userId = session.user.id;

    // Pull every event for the user that may be reminder-relevant, joined to the
    // bovine so we can surface the ear tag / name.
    const rows = await db
      .select({
        id: healthEvent.id,
        date: healthEvent.date,
        eventType: healthEvent.eventType,
        productName: healthEvent.productName,
        withdrawalDays: healthEvent.withdrawalDays,
        nextDueDate: healthEvent.nextDueDate,
        bovineEarTag: healthEvent.bovineEarTag,
        bovineName: bovine.name,
        bovineStatus: bovine.status,
      })
      .from(healthEvent)
      .innerJoin(
        bovine,
        and(
          eq(healthEvent.bovineEarTag, bovine.earTag),
          eq(healthEvent.bovineUserId, bovine.userId),
        ),
      )
      .where(eq(healthEvent.bovineUserId, userId));

    // Normalize "today" to start-of-day so day diffs are whole days.
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    const HORIZON_DAYS = 30;

    const startOfDay = (d: Date) => {
      const x = new Date(d);
      x.setHours(0, 0, 0, 0);
      return x;
    };

    const upcoming: Array<{
      id: string;
      bovineEarTag: string;
      bovineName: string | null;
      eventType: string;
      productName: string | null;
      nextDueDate: string;
      daysUntilDue: number;
    }> = [];

    const withdrawals: Array<{
      id: string;
      bovineEarTag: string;
      bovineName: string | null;
      eventType: string;
      productName: string | null;
      withdrawalEndDate: string;
      daysRemaining: number;
    }> = [];

    for (const r of rows) {
      // Reminders are only useful for animals still in the herd.
      if (r.bovineStatus !== 'ativo') continue;

      // (a) Upcoming / overdue next dose
      if (r.nextDueDate) {
        const due = startOfDay(new Date(r.nextDueDate));
        const daysUntilDue = Math.round((due.getTime() - today.getTime()) / MS_PER_DAY);
        // Overdue (negative) or within the horizon window.
        if (daysUntilDue <= HORIZON_DAYS) {
          upcoming.push({
            id: r.id,
            bovineEarTag: r.bovineEarTag,
            bovineName: r.bovineName,
            eventType: r.eventType,
            productName: r.productName,
            nextDueDate: due.toISOString().split('T')[0],
            daysUntilDue,
          });
        }
      }

      // (b) Active withdrawal period: event date + withdrawalDays >= today.
      // Delegated to the shared helper; a row maps to at most one withdrawal.
      const [active] = computeActiveWithdrawals(
        [{ date: r.date, withdrawalDays: r.withdrawalDays, productName: r.productName, eventType: r.eventType }],
        today,
      );
      if (active) {
        withdrawals.push({
          id: r.id,
          bovineEarTag: r.bovineEarTag,
          bovineName: r.bovineName,
          eventType: r.eventType,
          productName: r.productName,
          withdrawalEndDate: active.withdrawalEndDate.toISOString().split('T')[0],
          daysRemaining: active.daysRemaining,
        });
      }
    }

    // Most urgent first.
    upcoming.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
    withdrawals.sort((a, b) => a.daysRemaining - b.daysRemaining);

    const overdueCount = upcoming.filter((u) => u.daysUntilDue < 0).length;

    return NextResponse.json(
      {
        upcoming,
        withdrawals,
        counts: {
          upcoming: upcoming.length,
          overdue: overdueCount,
          withdrawals: withdrawals.length,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error('Falha ao buscar lembretes sanitários:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
