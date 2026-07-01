import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db/index';
import { bovine, weighing } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { z } from 'zod';

// ─── Query validation ───────────────────────────────────────────────────────
// All filters are OPTIONAL — with no query string the report covers the whole
// herd (unchanged behaviour). When present, dates/numbers are coerced and
// bounded so a garbage value (e.g. ?from=banana, ?minWeight=NaN) yields a 400
// instead of an Invalid Date / NaN silently flowing into the queries below.
const reportQuerySchema = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    // Live weight in kg — sane livestock bounds.
    minWeight: z.coerce.number().min(0).max(5000).optional(),
    maxWeight: z.coerce.number().min(0).max(5000).optional(),
  })
  .refine((q) => !(q.from && q.to) || q.from <= q.to, {
    message: 'O parâmetro "from" deve ser anterior ou igual a "to".',
    path: ['from'],
  })
  .refine(
    (q) => !(q.minWeight != null && q.maxWeight != null) || q.minWeight <= q.maxWeight,
    { message: 'minWeight deve ser menor ou igual a maxWeight.', path: ['minWeight'] },
  );

// Hard cap on weighings pulled into memory so a very large herd (years of
// per-animal history) cannot OOM the route. Ordered by date DESC and capped;
// the per-animal grouping below re-sorts to date ASC, so "current weight"
// (latest) is always retained. GMD uses the oldest weighing WITHIN this window.
const MAX_WEIGHINGS = 20000;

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

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id;

    const parsed = reportQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Parâmetros inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }
    const { from, to, minWeight, maxWeight } = parsed.data;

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

    // Weighings for this user (current weight + GMD per animal). Optional date
    // window narrows the set; capped at MAX_WEIGHINGS most-recent rows so a
    // huge herd can't load unbounded history into memory.
    const weighingConditions = [eq(weighing.bovineUserId, userId)];
    if (from) weighingConditions.push(gte(weighing.date, from));
    if (to) weighingConditions.push(lte(weighing.date, to));

    const weighings = await db
      .select({
        bovineEarTag: weighing.bovineEarTag,
        date: weighing.date,
        weightKG: weighing.weightKG,
      })
      .from(weighing)
      .where(and(...weighingConditions))
      .orderBy(desc(weighing.date))
      .limit(MAX_WEIGHINGS);

    // Group weighings per animal, re-sorting to date ASC within each animal so
    // entries[0] is oldest and entries[last] is the current weight.
    const byEarTag: Record<string, Array<{ date: Date; weight: number }>> = {};
    for (const w of weighings) {
      if (!byEarTag[w.bovineEarTag]) byEarTag[w.bovineEarTag] = [];
      byEarTag[w.bovineEarTag].push({ date: new Date(w.date), weight: w.weightKG });
    }
    for (const earTag of Object.keys(byEarTag)) {
      byEarTag[earTag].sort((a, b) => a.date.getTime() - b.date.getTime());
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

    // Optional current-weight band. When active, only animals whose current
    // weight falls in [minWeight, maxWeight] are reported (animals without a
    // weighing are excluded, since they can't be placed in the band).
    const hasWeightFilter = minWeight != null || maxWeight != null;
    const filteredBovines = hasWeightFilter
      ? bovines.filter((b) => {
          const current = currentWeightOf(b.earTag);
          if (current == null) return false;
          if (minWeight != null && current < minWeight) return false;
          if (maxWeight != null && current > maxWeight) return false;
          return true;
        })
      : bovines;

    // ─── Composition aggregates ──────────────────────────────────────────────
    const byStatusMap: Record<string, number> = {};
    const bySexMap: Record<string, number> = {};
    const byClassMap: Record<string, number> = { bezerro: 0, novilha: 0, vaca: 0, sem_idade: 0 };

    let activeCount = 0;
    let weightSum = 0, weightCount = 0;
    let maleWeightSum = 0, maleWeightCount = 0;
    let femaleWeightSum = 0, femaleWeightCount = 0;

    const roster = filteredBovines.map((b) => {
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
        total: filteredBovines.length,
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
