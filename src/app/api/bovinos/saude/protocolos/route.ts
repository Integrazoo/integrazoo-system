import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db';
import { sanitaryProtocol } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { createSanitaryProtocolSchema } from '@/lib/models/sanitary_protocol';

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
        .from(sanitaryProtocol)
        .where(and(eq(sanitaryProtocol.id, id), eq(sanitaryProtocol.userId, session.user.id)))
        .limit(1);
      if (result.length === 0) return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });
      return NextResponse.json(result[0], { status: 200 });
    }

    const conditions: ReturnType<typeof eq>[] = [eq(sanitaryProtocol.userId, session.user.id)];
    if (searchParams.get('active') === 'true') conditions.push(eq(sanitaryProtocol.active, true));

    const data = await db
      .select()
      .from(sanitaryProtocol)
      .where(and(...conditions))
      .orderBy(desc(sanitaryProtocol.createdAt));

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('Falha ao buscar protocolos sanitários:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const body = await request.json();
    const parsed = createSanitaryProtocolSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const id = parsed.data.id ?? crypto.randomUUID();

    await db.insert(sanitaryProtocol).values({
      id,
      userId: session.user.id,
      name: parsed.data.name,
      eventType: parsed.data.eventType,
      productName: parsed.data.productName ?? null,
      audience: parsed.data.audience,
      minAgeMonths: parsed.data.minAgeMonths ?? null,
      maxAgeMonths: parsed.data.maxAgeMonths ?? null,
      scheduleType: parsed.data.scheduleType,
      intervalDays: parsed.data.intervalDays ?? null,
      scheduleMonths: parsed.data.scheduleMonths ?? null,
      graceDays: parsed.data.graceDays,
      withdrawalDays: parsed.data.withdrawalDays ?? null,
      active: parsed.data.active,
      observation: parsed.data.observation ?? null,
    }).onConflictDoNothing({ target: sanitaryProtocol.id });

    const persisted = await db
      .select()
      .from(sanitaryProtocol)
      .where(and(eq(sanitaryProtocol.id, id), eq(sanitaryProtocol.userId, session.user.id)))
      .limit(1);

    if (persisted.length === 0) {
      return NextResponse.json({ error: 'Falha ao persistir protocolo' }, { status: 500 });
    }

    return NextResponse.json(persisted[0], { status: 201 });
  } catch (error) {
    console.error('Falha ao criar protocolo sanitário:', error);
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
    const parsed = createSanitaryProtocolSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const existing = await db
      .select({ id: sanitaryProtocol.id })
      .from(sanitaryProtocol)
      .where(and(eq(sanitaryProtocol.id, id), eq(sanitaryProtocol.userId, session.user.id)))
      .limit(1);
    if (existing.length === 0) return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });

    const updated = await db
      .update(sanitaryProtocol)
      .set({
        name: parsed.data.name,
        eventType: parsed.data.eventType,
        productName: parsed.data.productName ?? null,
        audience: parsed.data.audience,
        minAgeMonths: parsed.data.minAgeMonths ?? null,
        maxAgeMonths: parsed.data.maxAgeMonths ?? null,
        scheduleType: parsed.data.scheduleType,
        intervalDays: parsed.data.intervalDays ?? null,
        scheduleMonths: parsed.data.scheduleMonths ?? null,
        graceDays: parsed.data.graceDays,
        withdrawalDays: parsed.data.withdrawalDays ?? null,
        active: parsed.data.active,
        observation: parsed.data.observation ?? null,
      })
      .where(and(eq(sanitaryProtocol.id, id), eq(sanitaryProtocol.userId, session.user.id)))
      .returning();

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('Falha ao atualizar protocolo sanitário:', error);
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
      .select({ id: sanitaryProtocol.id })
      .from(sanitaryProtocol)
      .where(and(eq(sanitaryProtocol.id, id), eq(sanitaryProtocol.userId, session.user.id)))
      .limit(1);
    if (existing.length === 0) return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });

    await db.delete(sanitaryProtocol).where(and(eq(sanitaryProtocol.id, id), eq(sanitaryProtocol.userId, session.user.id)));
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Falha ao excluir protocolo sanitário:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
