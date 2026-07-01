import { NextResponse } from 'next/server';
import { db } from '@/db';
import { paddock, bovine, weighing } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and, desc, sql } from 'drizzle-orm';
import { paddockZodSchema, type PaddockWithStats } from '@/lib/models/paddock';

// One animal unit (UA) = 450 kg of live weight.
const KG_PER_UA = 450;

// GET — list paddocks, each enriched with headCount + summed UA + UA/ha +
// excludedHeadCount (live animals missing a weighing). Reuses the latest-weight
// Map pattern from /api/bovinos.
export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    const userId = session.user.id;

    const paddocks = await db
      .select()
      .from(paddock)
      .where(eq(paddock.userId, userId))
      .orderBy(desc(paddock.active), paddock.name);

    // Aggregate per-paddock stats in SQL so a large herd never loads every
    // animal/weighing into memory. A DISTINCT ON subquery picks each animal's
    // latest weighing; the outer query joins live animals to it and groups by
    // paddock to produce headCount, summed weight (for UA), and the count of
    // animals with no weighing (excludedHeadCount).
    const aggRows = await db
      .select({
        paddockId: bovine.currentPaddockId,
        head: sql<number>`count(*)::int`,
        weightSum: sql<number>`coalesce(sum(lw.weight_kg), 0)`,
        excluded: sql<number>`count(*) filter (where lw.weight_kg is null)::int`,
      })
      .from(bovine)
      .leftJoin(
        sql`(
          select distinct on (${weighing.bovineEarTag})
            ${weighing.bovineEarTag} as ear_tag,
            ${weighing.weightKG} as weight_kg
          from ${weighing}
          where ${weighing.bovineUserId} = ${userId}
          order by ${weighing.bovineEarTag}, ${weighing.date} desc
        ) lw`,
        sql`lw.ear_tag = ${bovine.earTag}`,
      )
      .where(
        and(
          eq(bovine.userId, userId),
          eq(bovine.status, 'ativo'),
          sql`${bovine.currentPaddockId} is not null`,
        ),
      )
      .groupBy(bovine.currentPaddockId);

    // paddockId -> { head, ua, excluded }. UA = summed live weight / KG_PER_UA.
    const agg = new Map<string, { head: number; ua: number; excluded: number }>();
    for (const row of aggRows) {
      if (!row.paddockId) continue;
      agg.set(row.paddockId, {
        head: Number(row.head),
        ua: Number(row.weightSum) / KG_PER_UA,
        excluded: Number(row.excluded),
      });
    }

    const data: PaddockWithStats[] = paddocks.map((p) => {
      const bucket = agg.get(p.id) ?? { head: 0, ua: 0, excluded: 0 };
      const area = p.areaHectares != null ? Number(p.areaHectares) : null;
      // UA/ha shown only when we have an area AND at least one weighed animal.
      const uaPerHa =
        area != null && area > 0 && bucket.excluded < bucket.head
          ? bucket.ua / area
          : null;
      return {
        id: p.id,
        name: p.name,
        areaHectares: area,
        forageType: p.forageType,
        notes: p.notes,
        active: p.active,
        createdAt: p.createdAt as unknown as string,
        updatedAt: p.updatedAt as unknown as string,
        headCount: bucket.head,
        totalUA: bucket.ua,
        uaPerHa,
        excludedHeadCount: bucket.excluded,
      };
    });

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('Falha ao buscar piquetes:', error);
    return NextResponse.json({ error: 'Erro interno ao buscar piquetes' }, { status: 500 });
  }
}

// POST — create a paddock. Unique name per rancher -> 409 on duplicate.
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = paddockZodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { name, areaHectares, forageType, notes, active } = parsed.data;

    const inserted = await db
      .insert(paddock)
      .values({
        name,
        // numeric col (neon-http) wants string|null.
        areaHectares: areaHectares != null ? String(areaHectares) : null,
        forageType: forageType ?? null,
        notes: notes ?? null,
        active,
        userId: session.user.id,
      })
      .onConflictDoNothing({ target: [paddock.userId, paddock.name] })
      .returning();

    // Empty returning => the (userId, name) unique index rejected it.
    if (inserted.length === 0) {
      return NextResponse.json(
        { error: 'Já existe um piquete com este nome.' },
        { status: 409 },
      );
    }

    return NextResponse.json({ paddock: inserted[0] }, { status: 201 });
  } catch (error) {
    console.error('Falha ao criar piquete:', error);
    return NextResponse.json({ error: 'Erro interno ao criar piquete' }, { status: 500 });
  }
}
