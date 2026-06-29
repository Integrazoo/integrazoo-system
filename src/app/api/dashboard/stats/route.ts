import { NextResponse } from 'next/server';
import { db } from '@/db/index';
import { bovine, weighing, disposal, reproductiveEvent } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and, count, sql, desc, avg } from 'drizzle-orm';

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
          sql`${weighing.date} >= ${thirtyDaysAgo}`
        )),

      db.select({
        avg: avg(weighing.weightKG)
      })
        .from(weighing)
        .innerJoin(bovine, and(eq(weighing.bovineEarTag, bovine.earTag), eq(weighing.bovineUserId, bovine.userId)))
        .where(and(
          eq(weighing.bovineUserId, userId),
          eq(bovine.status, 'ativo'),
          sql`${weighing.date} >= ${sixtyDaysAgo}`,
          sql`${weighing.date} < ${thirtyDaysAgo}`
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
      .where(and(eq(weighing.bovineUserId, userId), eq(bovine.status, 'ativo'), sql`${weighing.date} >= ${sixMonthsAgo}`))
      .groupBy(weighingDay, bovine.sex)
      .orderBy(weighingDay);

    // Build a date -> { maleAvg, femaleAvg } map
    const weightByDateSex: Record<string, { maleAvg?: number | null; femaleAvg?: number | null }> = {};

    weighingsByDateSex.forEach((w: any) => {
      const date = new Date(w.date).toISOString().split('T')[0];
      if (!weightByDateSex[date]) weightByDateSex[date] = {};
      const avgVal = w.avg ? parseFloat(w.avg) : null;
      if (w.sex === 'macho') {
        weightByDateSex[date].maleAvg = avgVal;
      } else if (w.sex === 'fêmea' || w.sex === 'femea') {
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

    const maleAvgOverall = avgBySex.find((r: any) => r.sex === 'macho')?.avg || null;
    const femaleAvgOverall = avgBySex.find((r: any) => r.sex === 'fêmea' || r.sex === 'femea')?.avg || null;

    // Format response
    const stats: any = {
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
      const pregnancyRate = inseminationCount > 0 ? (positiveCount / inseminationCount) * 100 : null;

      // Fetch all parto events to compute IEP (interval between parto events)
      const partoEvents = await db.select({ id: reproductiveEvent.id, date: reproductiveEvent.date, bovineEarTag: reproductiveEvent.bovineEarTag })
        .from(reproductiveEvent)
        .innerJoin(bovine, and(eq(reproductiveEvent.bovineEarTag, bovine.earTag), eq(reproductiveEvent.bovineUserId, bovine.userId)))
        .where(and(eq(reproductiveEvent.bovineUserId, userId), eq(reproductiveEvent.eventType, 'parto'), eq(bovine.status, 'ativo')))
        .orderBy(reproductiveEvent.bovineEarTag, reproductiveEvent.date);

      // Compute intervals (days)
      const perEarTag: Record<string, Date[]> = {};
      partoEvents.forEach((e: any) => {
        if (!perEarTag[e.bovineEarTag]) perEarTag[e.bovineEarTag] = [];
        perEarTag[e.bovineEarTag].push(new Date(e.date));
      });

      const intervalsDays: number[] = [];
      Object.values(perEarTag).forEach((dates) => {
        for (let i = 1; i < dates.length; i++) {
          const diffDays = Math.round((dates[i].getTime() - dates[i - 1].getTime()) / (1000 * 60 * 60 * 24));
          intervalsDays.push(diffDays);
        }
      });

      const avgIEPDays = intervalsDays.length > 0 ? Math.round(intervalsDays.reduce((a, b) => a + b, 0) / intervalsDays.length) : null;

      // Compute IPP: difference between first parto and dateOfBirth of bovine
      const partoWithBirth = await db.select({ bovineEarTag: reproductiveEvent.bovineEarTag, partoDate: reproductiveEvent.date, dateOfBirth: bovine.dateOfBirth })
        .from(reproductiveEvent)
        .innerJoin(bovine, and(eq(reproductiveEvent.bovineEarTag, bovine.earTag), eq(reproductiveEvent.bovineUserId, bovine.userId)))
        .where(and(eq(reproductiveEvent.bovineUserId, userId), eq(reproductiveEvent.eventType, 'parto'), eq(bovine.status, 'ativo')))
        .orderBy(reproductiveEvent.bovineEarTag, reproductiveEvent.date);

      const firstPartosByEarTag: Record<string, { partoDate: Date; dateOfBirth?: Date | null }> = {};
      partoWithBirth.forEach((r: any) => {
        if (!firstPartosByEarTag[r.bovineEarTag]) {
          firstPartosByEarTag[r.bovineEarTag] = { partoDate: new Date(r.partoDate), dateOfBirth: r.dateOfBirth ? new Date(r.dateOfBirth) : undefined };
        }
      });

      const ippDaysArr: number[] = [];
      Object.values(firstPartosByEarTag).forEach((v) => {
        if (v.dateOfBirth && v.partoDate && v.partoDate > v.dateOfBirth) {
          const days = Math.round((v.partoDate.getTime() - v.dateOfBirth.getTime()) / (1000 * 60 * 60 * 24));
          ippDaysArr.push(days);
        }
      });

      const avgIPPDays = ippDaysArr.length > 0 ? Math.round(ippDaysArr.reduce((a, b) => a + b, 0) / ippDaysArr.length) : null;

      stats.reproduction = {
        pregnancyRate: pregnancyRate !== null ? Number(pregnancyRate.toFixed(1)) : null,
        avgIEPDays: avgIEPDays,
        avgIPPDays: avgIPPDays,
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
          earTag: reproductiveEvent.bovineEarTag,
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

      // --- Predictive Calving ---
      const partoByEarTag: Record<string, Date[]> = {};
      partoEventsForCalving.forEach((e: any) => {
        if (!partoByEarTag[e.earTag]) partoByEarTag[e.earTag] = [];
        partoByEarTag[e.earTag].push(new Date(e.date));
      });

      const GESTATION_DAYS = 280;
      const seenCalvingEarTags = new Set<string>();
      const predictedCalvings: any[] = [];

      // Sort desc so we take the most recent insemination per cow first
      const sortedInseminations = [...inseminationEventsForCalving].sort(
        (a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      for (const event of sortedInseminations) {
        const earTag = event.earTag;
        if (seenCalvingEarTags.has(earTag)) continue;
        seenCalvingEarTags.add(earTag);

        const inseminDate = new Date(event.date);
        const expectedBirth = new Date(inseminDate.getTime() + GESTATION_DAYS * 24 * 60 * 60 * 1000);

        // Skip if this cow already had a parto after this insemination
        const partos = partoByEarTag[earTag] || [];
        const hasPartoAfter = partos.some((p) => p > inseminDate);
        if (hasPartoAfter) continue;

        const daysUntilBirth = Math.round(
          (expectedBirth.getTime() - analyticsToday.getTime()) / (1000 * 60 * 60 * 24)
        );

        predictedCalvings.push({
          bovineEarTag: earTag,
          bovineName: event.bovineName ?? null,
          bovineBreed: event.bovineBreed ?? null,
          eventDate: event.date,
          eventType: event.eventType,
          expectedBirthDate: expectedBirth.toISOString().split('T')[0],
          daysUntilBirth,
        });
      }

      predictedCalvings.sort((a, b) => a.daysUntilBirth - b.daysUntilBirth);

      // --- Breed GMD ---
      const perBovineData: Record<string, { breed: string; entries: Array<{ date: Date; weight: number }> }> = {};
      breedWeighingsData.forEach((w: any) => {
        if (!w.breed) return;
        if (!perBovineData[w.bovineEarTag]) {
          perBovineData[w.bovineEarTag] = { breed: w.breed, entries: [] };
        }
        perBovineData[w.bovineEarTag].entries.push({ date: new Date(w.date), weight: w.weightKG });
      });

      const breedGMDsMap: Record<string, number[]> = {};
      Object.values(perBovineData).forEach(({ breed, entries }) => {
        if (entries.length < 2) return;
        const first = entries[0];
        const last = entries[entries.length - 1];
        const days = (last.date.getTime() - first.date.getTime()) / (1000 * 60 * 60 * 24);
        if (days <= 0) return;
        const gmd = (last.weight - first.weight) / days;
        if (!breedGMDsMap[breed]) breedGMDsMap[breed] = [];
        breedGMDsMap[breed].push(gmd);
      });

      const breedGMD = Object.entries(breedGMDsMap)
        .map(([breed, gmds]) => ({
          breed,
          avgGMD: Number((gmds.reduce((a, b) => a + b, 0) / gmds.length).toFixed(3)),
        }))
        .sort((a, b) => b.avgGMD - a.avgGMD);

      stats.predictedCalvings = predictedCalvings;
      stats.breedGMD = breedGMD;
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
