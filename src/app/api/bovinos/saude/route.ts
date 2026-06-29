import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db';
import { healthEvent, bovine } from '@/db/schema';
import { eq, and, desc, count, gte, lte } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { createHealthEventSchema } from '@/lib/models/health_event';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    if (id) {
      const result = await db
        .select()
        .from(healthEvent)
        .where(and(eq(healthEvent.id, id), eq(healthEvent.bovineUserId, session.user.id)))
        .limit(1);
      if (result.length === 0) return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });
      return NextResponse.json(result[0], { status: 200 });
    }

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50), 100);
    const offset = (page - 1) * limit;

    const earTag = searchParams.get('earTag');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const conditions: ReturnType<typeof eq>[] = [eq(healthEvent.bovineUserId, session.user.id)];
    if (earTag) conditions.push(eq(healthEvent.bovineEarTag, earTag));
    if (startDate) conditions.push(gte(healthEvent.date, new Date(startDate)));
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      conditions.push(lte(healthEvent.date, e));
    }

    const whereClause = and(...conditions);

    const [data, totalResult] = await Promise.all([
      db.select().from(healthEvent).where(whereClause).orderBy(desc(healthEvent.date)).limit(limit).offset(offset),
      db.select({ value: count() }).from(healthEvent).where(whereClause),
    ]);

    const totalItems = totalResult[0].value;
    const totalPages = Math.ceil(totalItems / limit);

    return NextResponse.json({
      data,
      pagination: { currentPage: page, totalPages, totalItems, perPage: limit, hasNextPage: page < totalPages, hasPreviousPage: page > 1 },
    }, { status: 200 });
  } catch (error) {
    console.error('Falha ao buscar eventos sanitários:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const body = await request.json();
    const parsed = createHealthEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const existingBovine = await db
      .select({ earTag: bovine.earTag })
      .from(bovine)
      .where(and(eq(bovine.earTag, parsed.data.bovineEarTag), eq(bovine.userId, session.user.id)))
      .limit(1);
    if (existingBovine.length === 0) return NextResponse.json({ error: 'Bovino não encontrado' }, { status: 404 });

    // Idempotency: reuse the client-settable PK so a replayed offline request
    // is a safe no-op instead of inserting a duplicate.
    const id = parsed.data.id ?? crypto.randomUUID();

    await db.insert(healthEvent).values({
      id,
      date: parsed.data.date ?? new Date(),
      eventType: parsed.data.eventType,
      productName: parsed.data.productName ?? null,
      dose: parsed.data.dose ?? null,
      batchNumber: parsed.data.batchNumber ?? null,
      withdrawalDays: parsed.data.withdrawalDays ?? null,
      nextDueDate: parsed.data.nextDueDate ?? null,
      observation: parsed.data.observation ?? null,
      bovineEarTag: parsed.data.bovineEarTag,
      bovineUserId: session.user.id,
    }).onConflictDoNothing({ target: healthEvent.id });

    // Re-SELECT by (id AND bovineUserId) so a lost-response retry still returns
    // a clean, owner-scoped row.
    const persisted = await db
      .select()
      .from(healthEvent)
      .where(and(eq(healthEvent.id, id), eq(healthEvent.bovineUserId, session.user.id)))
      .limit(1);

    if (persisted.length === 0) {
      return NextResponse.json({ error: 'Falha ao persistir evento sanitário' }, { status: 500 });
    }

    return NextResponse.json(persisted[0], { status: 201 });
  } catch (error) {
    console.error('Falha ao criar evento sanitário:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const url = new URL((request as NextRequest).url);
    const id = url.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID obrigatório' }, { status: 400 });

    const body = await request.json();
    const parsed = createHealthEventSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const existing = await db
      .select({ id: healthEvent.id })
      .from(healthEvent)
      .where(and(eq(healthEvent.id, id), eq(healthEvent.bovineUserId, session.user.id)))
      .limit(1);
    if (existing.length === 0) return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });

    const updateData: Partial<typeof healthEvent.$inferInsert> = {};
    if (parsed.data.date !== undefined) updateData.date = parsed.data.date;
    if (parsed.data.eventType !== undefined) updateData.eventType = parsed.data.eventType;
    if (parsed.data.productName !== undefined) updateData.productName = parsed.data.productName;
    if (parsed.data.dose !== undefined) updateData.dose = parsed.data.dose;
    if (parsed.data.batchNumber !== undefined) updateData.batchNumber = parsed.data.batchNumber;
    if (parsed.data.withdrawalDays !== undefined) updateData.withdrawalDays = parsed.data.withdrawalDays;
    if (parsed.data.nextDueDate !== undefined) updateData.nextDueDate = parsed.data.nextDueDate;
    if (parsed.data.observation !== undefined) updateData.observation = parsed.data.observation;

    const updated = await db
      .update(healthEvent)
      .set(updateData)
      .where(and(eq(healthEvent.id, id), eq(healthEvent.bovineUserId, session.user.id)))
      .returning();

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('Falha ao atualizar evento sanitário:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const id = request.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID obrigatório' }, { status: 400 });

    const existing = await db
      .select({ id: healthEvent.id })
      .from(healthEvent)
      .where(and(eq(healthEvent.id, id), eq(healthEvent.bovineUserId, session.user.id)))
      .limit(1);
    if (existing.length === 0) return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });

    await db.delete(healthEvent).where(and(eq(healthEvent.id, id), eq(healthEvent.bovineUserId, session.user.id)));
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Falha ao excluir evento sanitário:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
