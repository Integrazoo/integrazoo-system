import { NextResponse } from 'next/server';
import { db } from '@/db/index';
import { bovine, weighing, disposal, reproductiveEvent } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and, count, sql, desc, avg, gte, lt } from 'drizzle-orm';
import {
  pregnancyRate as computePregnancyRate,
  avgIEPDays as computeAvgIEPDays,
  avgIPPDays as computeAvgIPPDays,
  predictCalvings,
  breedGMD as computeBreedGMD,
  type ReproductionStats,
  type PredictedCalving,
  type BreedGMD,
} from '@/lib/utils/stats-helpers';

// Fields assembled incrementally below. The query-derived blocks (overview,
// distribution, recent, chartData) keep their inferred literal types; only the
// blocks that are reassigned or added after construction need declaring here.
interface DashboardStats {
  overview: Record<string, unknown>;
  distribution: Record<string, unknown>;
  recent: Record<string, unknown>;
  chartData: unknown;
  reproduction: ReproductionStats;
  predictedCalvings?: PredictedCalving[];
  breedGMD?: BreedGMD[];
}

export async function GET() {
  try {

    const session = await auth.api.getSession({
      headers: await headers()
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    // Fetch all statistics in parallel
    const [
      totalBovinesResult,
      activeBovinesResult,
      statusDistribution,
      sexDistribution,
      recentWeighings,
      totalWeighingsResult,
      averageWeightResult,
      recentDisposals,
      totalDisposalsResult,
      recentBovines
    ] = await Promise.all([
      // Total bovines
      db.select({ count: count() })
        .from(bovine)
        .where(eq(bovine.userId, userId)),

      // Active bovines
      db.select({ count: count() })
        .from(bovine)
        .where(and(
          eq(bovine.userId, userId),
          eq(bovine.status, 'ativo')
        )),

      // Status distribution
      db.select({
        status: bovine.status,
        count: count()
      })
        .from(bovine)
        .where(eq(bovine.userId, userId))
        .groupBy(bovine.status),

      // Sex distribution
      db.select({
        sex: bovine.sex,
        count: count()
      })
        .from(bovine)
        .where(and(eq(bovine.userId, userId), eq(bovine.status, 'ativo')))
        .groupBy(bovine.sex),

      // Recent weighings (last 10)
      db.select({
        id: weighing.id,
        date: weighing.date,
        weightKG: weighing.weightKG,
        earTag: weighing.bovineEarTag,
      })
        .from(weighing)
        .innerJoin(bovine, and(eq(weighing.bovineEarTag, bovine.earTag), eq(weighing.bovineUserId, bovine.userId)))
        .where(and(eq(weighing.bovineUserId, userId), eq(bovine.status, 'ativo')))
        .orderBy(desc(weighing.date))
        .limit(10),

      // Total weighings
      db.select({ count: count() })
        .from(weighing)
        .innerJoin(bovine, and(eq(weighing.bovineEarTag, bovine.earTag), eq(weighing.bovineUserId, bovine.userId)))
        .where(and(eq(weighing.bovineUserId, userId), eq(bovine.status, 'ativo'))),

      // Average weight from recent weighings
      db.select({
        avg: avg(weighing.weightKG)
      })
        .from(weighing)
        .innerJoin(bovine, and(eq(weighing.bovineEarTag, bovine.earTag), eq(weighing.bovineUserId, bovine.userId)))
        .where(and(eq(weighing.bovineUserId, userId), eq(bovine.status, 'ativo'))),

      // Recent disposals (last 5)
      db.select({
        id: disposal.id,
        date: disposal.date,
        reason: disposal.reason,
        earTag: disposal.bovineEarTag,
        observation: disposal.observation
      })
        .from(disposal)
        .where(eq(disposal.bovineUserId, userId))
        .orderBy(desc(disposal.date))
        .limit(5),

      // Total disposals
      db.select({ count: count() })
        .from(disposal)
        .where(eq(disposal.bovineUserId, userId)),

      // Recent bovines added (last 5)
      db.select({
        earTag: bovine.earTag,
        name: bovine.name,
        sex: bovine.sex,
        breed: bovine.breed,
        status: bovine.status,
        createdAt: bovine.createdAt
      })
        .from(bovine)
        .where(and(eq(bovine.userId, userId), eq(bovine.status, 'ativo')))
        .orderBy(desc(bovine.createdAt))
        .limit(5)
    ]);

    // Calculate growth rate (comparing last 30 days vs previous 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const [weighingsLast30Days, weighingsPrevious30Days] = await Promise.all([
      db.select({
        avg: avg(weighing.weightKG)
      })
        .from(weighing)
        .innerJoin(bovine, and(eq(weighing.bovineEarTag, bovine.earTag), eq(weighing.bovineUserId, bovine.userId)))
        .where(and(
          eq(weighing.bovineUserId, userId),
          eq(bovine.status, 'ativo'),
          gte(weighing.date, thirtyDaysAgo)
        )),

      db.select({
        avg: avg(weighing.weightKG)
      })
        .from(weighing)
        .innerJoin(bovine, and(eq(weighing.bovineEarTag, bovine.earTag), eq(weighing.bovineUserId, bovine.userId)))
        .where(and(
          eq(weighing.bovineUserId, userId),
          eq(bovine.status, 'ativo'),
          gte(weighing.date, sixtyDaysAgo),
          lt(weighing.date, thirtyDaysAgo)
        ))
    ]);

    const avgWeightLast30 = weighingsLast30Days[0]?.avg ? parseFloat(weighingsLast30Days[0].avg) : 0;
    const avgWeightPrevious30 = weighingsPrevious30Days[0]?.avg ? parseFloat(weighingsPrevious30Days[0].avg) : 0;
    
    let growthRate = 0;
    if (avgWeightPrevious30 > 0) {
      growthRate = ((avgWeightLast30 - avgWeightPrevious30) / avgWeightPrevious30) * 100;
    }

    // Fetch historical weight data for chart (grouped by date and sex, last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const weighingDay = sql<string>`date_trunc('day', ${weighing.date})`;
    const weighingsByDateSex = await db.select({
      date: weighingDay,
      sex: bovine.sex,
      avg: avg(weighing.weightKG)
    })
      .from(weighing)
      .leftJoin(bovine, and(eq(weighing.bovineEarTag, bovine.earTag), eq(weighing.bovineUserId, bovine.userId)))
      .where(and(eq(weighing.bovineUserId, userId), eq(bovine.status, 'ativo'), gte(weighing.date, sixMonthsAgo)))
      .groupBy(weighingDay, bovine.sex)
      .orderBy(weighingDay);

    // Build a date -> { maleAvg, femaleAvg } map
    const weightByDateSex: Record<string, { maleAvg?: number | null; femaleAvg?: number | null }> = {};

    weighingsByDateSex.forEach((w) => {
      const date = new Date(w.date).toISOString().split('T')[0];
      if (!weightByDateSex[date]) weightByDateSex[date] = {};
      const avgVal = w.avg ? parseFloat(w.avg) : null;
      if (w.sex === 'macho') {
        weightByDateSex[date].maleAvg = avgVal;
      } else if (w.sex === 'fêmea') {
        weightByDateSex[date].femaleAvg = avgVal;
      }
    });

    const chartData = Object.entries(weightByDateSex)
      .map(([date, { maleAvg, femaleAvg }]) => ({
        date: new Date(date).toLocaleDateString('pt-BR', { timeZone: 'UTC' }),
        maleAvg: typeof maleAvg === 'number' ? Math.round(maleAvg * 10) / 10 : null,
        femaleAvg: typeof femaleAvg === 'number' ? Math.round(femaleAvg * 10) / 10 : null
      }))
      .sort((a, b) => {
        const dateA = a.date.split('/').reverse().join('-');
        const dateB = b.date.split('/').reverse().join('-');
        return dateA.localeCompare(dateB);
      });

    // Compute overall average by sex for overview
    const avgBySex = await db.select({ sex: bovine.sex, avg: avg(weighing.weightKG) })
      .from(weighing)
      .innerJoin(bovine, and(eq(weighing.bovineEarTag, bovine.earTag), eq(weighing.bovineUserId, bovine.userId)))
      .where(and(eq(weighing.bovineUserId, userId), eq(bovine.status, 'ativo')))
      .groupBy(bovine.sex);

    const maleAvgOverall = avgBySex.find((r) => r.sex === 'macho')?.avg || null;
    const femaleAvgOverall = avgBySex.find((r) => r.sex === 'fêmea')?.avg || null;

    // Format response
    const stats: DashboardStats = {
      overview: {
        totalBovines: totalBovinesResult[0].count,
        activeBovines: activeBovinesResult[0].count,
        totalWeighings: totalWeighingsResult[0].count,
        totalDisposals: totalDisposalsResult[0].count,
        averageWeight: averageWeightResult[0]?.avg 
          ? parseFloat(averageWeightResult[0].avg).toFixed(1)
          : '0',
        averageWeightMale: maleAvgOverall ? parseFloat(maleAvgOverall).toFixed(1) : null,
        averageWeightFemale: femaleAvgOverall ? parseFloat(femaleAvgOverall).toFixed(1) : null,
        growthRate: growthRate.toFixed(1)
      },
      distribution: {
        byStatus: statusDistribution.map(item => ({
          status: item.status,
          count: item.count
        })),
        bySex: sexDistribution.map(item => ({
          sex: item.sex,
          count: item.count
        }))
      },
      recent: {
        weighings: recentWeighings,
        disposals: recentDisposals,
        bovines: recentBovines
      },
      chartData: chartData,
      reproduction: {
        pregnancyRate: null,
        avgIEPDays: null,
        avgIPPDays: null
      }
    };

    // -------- Reproductive statistics computation --------
    try {
      const [inseminationCountRes, positiveCountRes] = await Promise.all([
        db.select({ value: count() }).from(reproductiveEvent).innerJoin(bovine, and(eq(reproductiveEvent.bovineEarTag, bovine.earTag), eq(reproductiveEvent.bovineUserId, bovine.userId))).where(and(eq(reproductiveEvent.bovineUserId, userId), eq(reproductiveEvent.eventType, 'inseminação'), eq(bovine.status, 'ativo'))),
        db.select({ value: count() }).from(reproductiveEvent).innerJoin(bovine, and(eq(reproductiveEvent.bovineEarTag, bovine.earTag), eq(reproductiveEvent.bovineUserId, bovine.userId))).where(and(eq(reproductiveEvent.bovineUserId, userId), eq(reproductiveEvent.result, 'positiva'), eq(bovine.status, 'ativo'))),
      ]);

      const inseminationCount = inseminationCountRes[0]?.value || 0;
      const positiveCount = positiveCountRes[0]?.value || 0;

      // Parto events (active bovines) for IEP, and parto+birth for IPP. Both
      // ordered by (earTag, date asc) as the helpers expect.
      const partoEvents = await db.select({ date: reproductiveEvent.date, bovineEarTag: reproductiveEvent.bovineEarTag })
        .from(reproductiveEvent)
        .innerJoin(bovine, and(eq(reproductiveEvent.bovineEarTag, bovine.earTag), eq(reproductiveEvent.bovineUserId, bovine.userId)))
        .where(and(eq(reproductiveEvent.bovineUserId, userId), eq(reproductiveEvent.eventType, 'parto'), eq(bovine.status, 'ativo')))
        .orderBy(reproductiveEvent.bovineEarTag, reproductiveEvent.date);

      const partoWithBirth = await db.select({ bovineEarTag: reproductiveEvent.bovineEarTag, partoDate: reproductiveEvent.date, dateOfBirth: bovine.dateOfBirth })
        .from(reproductiveEvent)
        .innerJoin(bovine, and(eq(reproductiveEvent.bovineEarTag, bovine.earTag), eq(reproductiveEvent.bovineUserId, bovine.userId)))
        .where(and(eq(reproductiveEvent.bovineUserId, userId), eq(reproductiveEvent.eventType, 'parto'), eq(bovine.status, 'ativo')))
        .orderBy(reproductiveEvent.bovineEarTag, reproductiveEvent.date);

      stats.reproduction = {
        pregnancyRate: computePregnancyRate(inseminationCount, positiveCount),
        avgIEPDays: computeAvgIEPDays(partoEvents),
        avgIPPDays: computeAvgIPPDays(partoWithBirth),
      };
    } catch (err) {
      console.error('Failed to compute reproduction stats:', err);
    }

    // -------- Predictive Calving + Breed GMD --------
    try {
      const analyticsToday = new Date();
      const calvingFrom = new Date(analyticsToday.getTime() - 7 * 24 * 60 * 60 * 1000);
      const calvingTo = new Date(analyticsToday.getTime() + 30 * 24 * 60 * 60 * 1000);

      const [inseminationEventsForCalving, partoEventsForCalving, breedWeighingsData] = await Promise.all([
        // Insemination/monta events for active fêmeas where expectedBirth is within window
        db.select({
          earTag: reproductiveEvent.bovineEarTag,
          date: reproductiveEvent.date,
          eventType: reproductiveEvent.eventType,
          bovineName: bovine.name,
          bovineBreed: bovine.breed,
        })
          .from(reproductiveEvent)
          .innerJoin(bovine, and(
            eq(reproductiveEvent.bovineEarTag, bovine.earTag),
            eq(reproductiveEvent.bovineUserId, bovine.userId),
          ))
          .where(and(
            eq(reproductiveEvent.bovineUserId, userId),
            eq(bovine.status, 'ativo'),
            eq(bovine.sex, 'fêmea'),
            sql`${reproductiveEvent.eventType} IN ('inseminação', 'monta')`,
            sql`(${reproductiveEvent.date} + interval '280 days') >= ${calvingFrom}`,
            sql`(${reproductiveEvent.date} + interval '280 days') <= ${calvingTo}`,
          ))
          .orderBy(reproductiveEvent.date),

        // All parto events to filter out already-calved cows
        db.select({
          bovineEarTag: reproductiveEvent.bovineEarTag,
          date: reproductiveEvent.date,
        })
          .from(reproductiveEvent)
          .where(and(
            eq(reproductiveEvent.bovineUserId, userId),
            eq(reproductiveEvent.eventType, 'parto'),
          )),

        // All weighings with breed for GMD computation
        db.select({
          bovineEarTag: weighing.bovineEarTag,
          breed: bovine.breed,
          date: weighing.date,
          weightKG: weighing.weightKG,
        })
          .from(weighing)
          .innerJoin(bovine, and(
            eq(weighing.bovineEarTag, bovine.earTag),
            eq(weighing.bovineUserId, bovine.userId),
          ))
          .where(and(
            eq(weighing.bovineUserId, userId),
            eq(bovine.status, 'ativo'),
            sql`${bovine.breed} IS NOT NULL`,
          ))
          .orderBy(weighing.bovineEarTag, weighing.date),
      ]);

      stats.predictedCalvings = predictCalvings(
        inseminationEventsForCalving,
        partoEventsForCalving,
        analyticsToday,
      );
      stats.breedGMD = computeBreedGMD(breedWeighingsData);
    } catch (err) {
      console.error('Failed to compute calving predictions or breed GMD:', err);
      stats.predictedCalvings = [];
      stats.breedGMD = [];
    }

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    );
  }
}
