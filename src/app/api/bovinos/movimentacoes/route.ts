import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db';
import { bovinePaddockMovement, bovine, paddock } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and, or, inArray, desc, gte, lte, count } from 'drizzle-orm';
import { movePaddockZodSchema } from '@/lib/models/movement';
import { alias } from 'drizzle-orm/pg-core';

// GET — movement log filterable by earTag / paddockId / date range.
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    const userId = session.user.id;

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(Math.max(1, parseInt(searchParams.get('limit') || '20', 10) || 20), 100);
    const offset = (page - 1) * limit;

    const earTag = searchParams.get('earTag');
    const paddockId = searchParams.get('paddockId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const conditions: ReturnType<typeof and>[] = [eq(bovinePaddockMovement.bovineUserId, userId)];
    if (earTag) conditions.push(eq(bovinePaddockMovement.bovineEarTag, earTag));
    // A paddock filter matches movements either out of OR into that paddock,
    // so an exit (fromPaddockId = paddockId, toPaddockId NULL) still appears
    // in that paddock's history alongside arrivals.
    if (paddockId)
      conditions.push(
        or(
          eq(bovinePaddockMovement.toPaddockId, paddockId),
          eq(bovinePaddockMovement.fromPaddockId, paddockId),
        ),
      );
    if (startDate) conditions.push(gte(bovinePaddockMovement.date, new Date(startDate)));
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      conditions.push(lte(bovinePaddockMovement.date, end));
    }

    const whereClause = and(...conditions);

    const fromPaddock = alias(paddock, 'from_paddock');
    const toPaddock = alias(paddock, 'to_paddock');

    const [data, totalResult] = await Promise.all([
      db
        .select({
          id: bovinePaddockMovement.id,
          date: bovinePaddockMovement.date,
          reason: bovinePaddockMovement.reason,
          observation: bovinePaddockMovement.observation,
          fromPaddockId: bovinePaddockMovement.fromPaddockId,
          fromPaddockName: fromPaddock.name,
          toPaddockId: bovinePaddockMovement.toPaddockId,
          toPaddockName: toPaddock.name,
          bovineEarTag: bovinePaddockMovement.bovineEarTag,
        })
        .from(bovinePaddockMovement)
        .leftJoin(fromPaddock, eq(bovinePaddockMovement.fromPaddockId, fromPaddock.id))
        .leftJoin(toPaddock, eq(bovinePaddockMovement.toPaddockId, toPaddock.id))
        .where(whereClause)
        .orderBy(desc(bovinePaddockMovement.date))
        .limit(limit)
        .offset(offset),
      db
        .select({ value: count() })
        .from(bovinePaddockMovement)
        .where(whereClause),
    ]);

    const totalItems = totalResult[0].value;
    const totalPages = Math.ceil(totalItems / limit);

    return NextResponse.json(
      {
        data,
        pagination: {
          currentPage: page,
          totalPages,
          totalItems,
          perPage: limit,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error('Falha ao buscar movimentações:', error);
    return NextResponse.json({ error: 'Erro interno ao buscar movimentações' }, { status: 500 });
  }
}

// POST — move N animals to one target paddock (or NULL = exit) in ONE batch.
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }
    const userId = session.user.id;

    const body = await request.json();
    const parsed = movePaddockZodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { toPaddockId, earTags, reason, observation, date } = parsed.data;
    // De-dupe ear tags to avoid double-inserting movement rows for the same animal.
    const uniqueEarTags = Array.from(new Set(earTags));

    // Validate the TARGET paddock ownership (when not an exit).
    if (toPaddockId != null) {
      const target = await db
        .select({ id: paddock.id })
        .from(paddock)
        .where(and(eq(paddock.id, toPaddockId), eq(paddock.userId, userId)))
        .limit(1);
      if (target.length === 0) {
        return NextResponse.json(
          { error: 'Piquete de destino não encontrado ou não pertence a você.' },
          { status: 404 },
        );
      }
    }

    // Validate EVERY ear tag belongs to the user AND is still 'ativo', and
    // capture its current paddock (which becomes fromPaddockId in the log).
    // A disposed animal (vendido/finalizado/morto) has currentPaddockId NULL
    // already and must not be re-assigned to a paddock — that would leave an
    // inconsistent row plus a stray movement log entry.
    const owned = await db
      .select({ earTag: bovine.earTag, currentPaddockId: bovine.currentPaddockId })
      .from(bovine)
      .where(
        and(
          eq(bovine.userId, userId),
          inArray(bovine.earTag, uniqueEarTags),
          eq(bovine.status, 'ativo'),
        ),
      );

    if (owned.length !== uniqueEarTags.length) {
      const ownedSet = new Set(owned.map((o) => o.earTag));
      const invalid = uniqueEarTags.filter((t) => !ownedSet.has(t));
      return NextResponse.json(
        {
          error: `Animais não encontrados, não pertencem a você ou não estão ativos: ${invalid.join(', ')}`,
        },
        { status: 404 },
      );
    }

    const fromByEarTag = new Map(owned.map((o) => [o.earTag, o.currentPaddockId]));
    const moveDate = date ?? new Date();

    // ONE batch: N movement inserts + N bovine currentPaddockId updates.
    // neon-http has no interactive transactions but db.batch() is atomic.
    const statements = [
      ...uniqueEarTags.map((earTag) =>
        db.insert(bovinePaddockMovement).values({
          date: moveDate,
          reason,
          observation: observation ?? null,
          fromPaddockId: fromByEarTag.get(earTag) ?? null,
          toPaddockId,
          bovineEarTag: earTag,
          bovineUserId: userId,
        }),
      ),
      ...uniqueEarTags.map((earTag) =>
        db
          .update(bovine)
          .set({ currentPaddockId: toPaddockId })
          .where(and(eq(bovine.earTag, earTag), eq(bovine.userId, userId))),
      ),
    ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.batch(statements as any);

    return NextResponse.json(
      { moved: uniqueEarTags.length, toPaddockId },
      { status: 201 },
    );
  } catch (error) {
    console.error('Falha ao registrar movimentação:', error);
    return NextResponse.json({ error: 'Erro interno ao registrar movimentação' }, { status: 500 });
  }
}
