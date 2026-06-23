import { NextResponse } from 'next/server';
import { db } from '@/db/index';
import { bovine, weighing } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';

// ─── Age classification ─────────────────────────────────────────────────────
// bezerro 0–18m · novilha/garrote 18–36m · vaca/touro 36m+

function ageInMonths(dob: Date | string | null | undefined): number | null {
  if (!dob) return null;
  const birth = typeof dob === 'string' ? new Date(dob) : dob;
  const today = new Date();
  let months = (today.getFullYear() - birth.getFullYear()) * 12;
  months += today.getMonth() - birth.getMonth();
  return months >= 0 ? months : null;
}

function classify(months: number | null): 'bezerro' | 'novilha' | 'vaca' | 'sem_idade' {
  if (months === null) return 'sem_idade';
  if (months < 18) return 'bezerro';
  if (months < 36) return 'novilha';
  return 'vaca';
}

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id;

    // All bovines for this user (roster + composition)
    const bovines = await db
      .select({
        earTag: bovine.earTag,
        name: bovine.name,
        sex: bovine.sex,
        breed: bovine.breed,
        status: bovine.status,
        dateOfBirth: bovine.dateOfBirth,
      })
      .from(bovine)
      .where(eq(bovine.userId, userId));

    // All weighings for this user (current weight + GMD per animal)
    const weighings = await db
      .select({
        bovineEarTag: weighing.bovineEarTag,
        date: weighing.date,
        weightKG: weighing.weightKG,
      })
      .from(weighing)
      .where(eq(weighing.bovineUserId, userId))
      .orderBy(weighing.bovineEarTag, weighing.date);

    // Group weighings per animal (already ordered by date asc)
    const byEarTag: Record<string, Array<{ date: Date; weight: number }>> = {};
    for (const w of weighings) {
      if (!byEarTag[w.bovineEarTag]) byEarTag[w.bovineEarTag] = [];
      byEarTag[w.bovineEarTag].push({ date: new Date(w.date), weight: w.weightKG });
    }

    const currentWeightOf = (earTag: string): number | null => {
      const entries = byEarTag[earTag];
      if (!entries || entries.length === 0) return null;
      return entries[entries.length - 1].weight;
    };

    const gmdOf = (earTag: string): number | null => {
      const entries = byEarTag[earTag];
      if (!entries || entries.length < 2) return null;
      const first = entries[0];
      const last = entries[entries.length - 1];
      const days = (last.date.getTime() - first.date.getTime()) / (1000 * 60 * 60 * 24);
      if (days <= 0) return null;
      return Number(((last.weight - first.weight) / days).toFixed(3));
    };

    // ─── Composition aggregates ──────────────────────────────────────────────
    const byStatusMap: Record<string, number> = {};
    const bySexMap: Record<string, number> = {};
    const byClassMap: Record<string, number> = { bezerro: 0, novilha: 0, vaca: 0, sem_idade: 0 };

    let activeCount = 0;
    let weightSum = 0, weightCount = 0;
    let maleWeightSum = 0, maleWeightCount = 0;
    let femaleWeightSum = 0, femaleWeightCount = 0;

    const roster = bovines.map((b) => {
      byStatusMap[b.status] = (byStatusMap[b.status] ?? 0) + 1;

      const months = ageInMonths(b.dateOfBirth);
      const klass = classify(months);
      const current = currentWeightOf(b.earTag);
      const gmd = gmdOf(b.earTag);

      if (b.status === 'ativo') {
        activeCount++;
        bySexMap[b.sex] = (bySexMap[b.sex] ?? 0) + 1;
        byClassMap[klass]++;
        if (current != null) {
          weightSum += current;
          weightCount++;
          if (b.sex === 'macho') { maleWeightSum += current; maleWeightCount++; }
          else { femaleWeightSum += current; femaleWeightCount++; }
        }
      }

      return {
        earTag: b.earTag,
        name: b.name,
        sex: b.sex,
        status: b.status,
        breed: b.breed,
        ageMonths: months,
        classification: klass,
        currentWeight: current,
        gmd,
      };
    });

    const byClass = [
      { key: 'bezerro', label: 'Bezerro(a) (0–18m)', count: byClassMap.bezerro },
      { key: 'novilha', label: 'Novilha/Garrote (18–36m)', count: byClassMap.novilha },
      { key: 'vaca', label: 'Vaca/Touro (36m+)', count: byClassMap.vaca },
    ];
    if (byClassMap.sem_idade > 0) {
      byClass.push({ key: 'sem_idade', label: 'Sem data de nascimento', count: byClassMap.sem_idade });
    }

    const byStatus = Object.entries(byStatusMap).map(([status, count]) => ({ status, count }));
    const bySex = Object.entries(bySexMap).map(([sex, count]) => ({ sex, count }));

    // ─── Top / bottom GMD performers (active animals with a computable GMD) ───
    const withGmd = roster
      .filter((r) => r.status === 'ativo' && r.gmd != null)
      .sort((a, b) => (b.gmd as number) - (a.gmd as number));

    const topGMD = withGmd.slice(0, 5);
    const bottomGMD = [...withGmd].reverse().slice(0, 5);

    return NextResponse.json({
      overview: {
        total: bovines.length,
        active: activeCount,
        averageWeight: weightCount > 0 ? Number((weightSum / weightCount).toFixed(1)) : null,
        averageWeightMale: maleWeightCount > 0 ? Number((maleWeightSum / maleWeightCount).toFixed(1)) : null,
        averageWeightFemale: femaleWeightCount > 0 ? Number((femaleWeightSum / femaleWeightCount).toFixed(1)) : null,
      },
      distribution: { byStatus, bySex, byClass },
      performers: { topGMD, bottomGMD },
      roster: roster.sort((a, b) => a.earTag.localeCompare(b.earTag, undefined, { numeric: true })),
    });
  } catch (error) {
    console.error('Error fetching herd report:', error);
    return NextResponse.json({ error: 'Failed to fetch herd report' }, { status: 500 });
  }
}
