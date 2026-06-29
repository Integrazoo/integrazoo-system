import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db';
import { paddock, bovine, weighing } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and, desc } from 'drizzle-orm';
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

    // Live animals (status='ativo') that are currently in some paddock.
    const animals = await db
      .select({
        earTag: bovine.earTag,
        currentPaddockId: bovine.currentPaddockId,
      })
      .from(bovine)
      .where(and(eq(bovine.userId, userId), eq(bovine.status, 'ativo')));

    // Build earTag -> latest weight map. Rows ordered date desc, first seen wins.
    const weighingRows = await db
      .select({
        bovineEarTag: weighing.bovineEarTag,
        weightKG: weighing.weightKG,
      })
      .from(weighing)
      .where(eq(weighing.bovineUserId, userId))
      .orderBy(desc(weighing.date));

    const latestWeight = new Map<string, number>();
    for (const row of weighingRows) {
      if (!latestWeight.has(row.bovineEarTag)) {
        latestWeight.set(row.bovineEarTag, Number(row.weightKG));
      }
    }

    // Aggregate per paddock.
    const agg = new Map<string, { head: number; ua: number; excluded: number }>();
    for (const a of animals) {
      if (!a.currentPaddockId) continue;
      const bucket = agg.get(a.currentPaddockId) ?? { head: 0, ua: 0, excluded: 0 };
      bucket.head += 1;
      const w = latestWeight.get(a.earTag);
      if (w != null) bucket.ua += w / KG_PER_UA;
      else bucket.excluded += 1;
      agg.set(a.currentPaddockId, bucket);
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
