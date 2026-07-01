import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db';
import { reproductiveEvent, bovine } from '@/db/schema';
import { eq, and, desc, count, gte, lte } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { createReproductiveEventSchema } from '@/lib/models/reproductive_event';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    if (id) {
      const result = await db.select().from(reproductiveEvent).where(
        and(eq(reproductiveEvent.id, id), eq(reproductiveEvent.bovineUserId, session.user.id))
      ).limit(1);
      if (result.length === 0) return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });
      return NextResponse.json(result[0], { status: 200 });
    }

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10), 100);
    const offset = (page - 1) * limit;

    const earTag = searchParams.get('earTag');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const conditions: any[] = [eq(reproductiveEvent.bovineUserId, session.user.id)];
    if (earTag) conditions.push(eq(reproductiveEvent.bovineEarTag, earTag));
    if (startDate) conditions.push(gte(reproductiveEvent.date, new Date(startDate)));
    if (endDate) { const e = new Date(endDate); e.setHours(23,59,59,999); conditions.push(lte(reproductiveEvent.date, e)); }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db.select().from(reproductiveEvent).where(whereClause).orderBy(desc(reproductiveEvent.date)).limit(limit).offset(offset),
      db.select({ value: count() }).from(reproductiveEvent).where(whereClause),
    ]);
    const totalItems = totalResult[0].value;
    const totalPages = Math.ceil(totalItems / limit);

    return NextResponse.json({ data, pagination: { currentPage: page, totalPages, totalItems, perPage: limit, hasNextPage: page < totalPages, hasPreviousPage: page > 1 } }, { status: 200 });
  } catch (error) {
    console.error('Falha ao buscar eventos reprodutivos:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const body = await request.json();
    const parsed = createReproductiveEventSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors }, { status: 400 });

    // verify bovine ownership
    const existingBovine = await db.select({ earTag: bovine.earTag }).from(bovine).where(and(eq(bovine.earTag, parsed.data.bovineEarTag), eq(bovine.userId, session.user.id))).limit(1);
    if (existingBovine.length === 0) return NextResponse.json({ error: 'Bovino não encontrado' }, { status: 404 });

    // Idempotency: reuse the client-settable PK so a replayed offline request
    // is a safe no-op instead of inserting a duplicate.
    const id = parsed.data.id ?? crypto.randomUUID();

    const toInsert = { id, date: parsed.data.date, eventType: parsed.data.eventType, result: parsed.data.result, observation: parsed.data.observation, bullEarTag: parsed.data.bullEarTag, bovineEarTag: parsed.data.bovineEarTag, bovineUserId: session.user.id };
    await db.insert(reproductiveEvent).values(toInsert).onConflictDoNothing({ target: reproductiveEvent.id });

    // Re-SELECT by (id AND bovineUserId) so a lost-response retry still returns
    // a clean, owner-scoped row.
    const persisted = await db
      .select()
      .from(reproductiveEvent)
      .where(and(eq(reproductiveEvent.id, id), eq(reproductiveEvent.bovineUserId, session.user.id)))
      .limit(1);

    if (persisted.length === 0) return NextResponse.json({ error: 'Falha ao persistir evento reprodutivo' }, { status: 500 });

    return NextResponse.json(persisted[0], { status: 201 });
  } catch (error) {
    console.error('Falha ao criar evento reprodutivo:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    const url = new URL((request as any).url);
    const id = url.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID obrigatório' }, { status: 400 });

    const body = await request.json();
    const updateSchema = createReproductiveEventSchema.partial();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors }, { status: 400 });

    const existing = await db.select({ id: reproductiveEvent.id }).from(reproductiveEvent).where(and(eq(reproductiveEvent.id, id), eq(reproductiveEvent.bovineUserId, session.user.id))).limit(1);
    if (existing.length === 0) return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });

    const updateData: any = {};
    if (parsed.data.date !== undefined) updateData.date = parsed.data.date;
    if (parsed.data.eventType !== undefined) updateData.eventType = parsed.data.eventType;
    if (parsed.data.result !== undefined) updateData.result = parsed.data.result;
    if (parsed.data.observation !== undefined) updateData.observation = parsed.data.observation;
    if (parsed.data.bullEarTag !== undefined) updateData.bullEarTag = parsed.data.bullEarTag;
    if (parsed.data.bovineEarTag !== undefined) {
      // verify ownership of new bovine
      const check = await db.select({ earTag: bovine.earTag }).from(bovine).where(and(eq(bovine.earTag, parsed.data.bovineEarTag), eq(bovine.userId, session.user.id))).limit(1);
      if (check.length === 0) return NextResponse.json({ error: 'Bovino novo não encontrado' }, { status: 404 });
      updateData.bovineEarTag = parsed.data.bovineEarTag;
    }

    const updated = await db.update(reproductiveEvent).set(updateData).where(and(eq(reproductiveEvent.id, id), eq(reproductiveEvent.bovineUserId, session.user.id))).returning();
    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('Falha ao atualizar evento reprodutivo:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    const id = request.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID obrigatório' }, { status: 400 });
    const existing = await db.select({ id: reproductiveEvent.id }).from(reproductiveEvent).where(and(eq(reproductiveEvent.id, id), eq(reproductiveEvent.bovineUserId, session.user.id))).limit(1);
    if (existing.length === 0) return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });
    await db.delete(reproductiveEvent).where(and(eq(reproductiveEvent.id, id), eq(reproductiveEvent.bovineUserId, session.user.id)));
    return NextResponse.json({ message: 'Evento deletado' }, { status: 200 });
  } catch (error) {
    console.error('Falha ao deletar evento reprodutivo:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
