import { NextResponse } from 'next/server';
import { db } from '@/db';
import { sanitaryProtocol, bovine, healthEvent } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { atStartOfDay } from '@/lib/utils/bovine-calculations';
import { z } from 'zod';

const applyProtocolSchema = z.object({
  protocolId: z.string().min(1),
  earTags: z.array(z.string().min(1)).min(1, 'Selecione ao menos um animal'),
  date: z.coerce.date().optional(),
});

// Records the protocol's manejo (a health event) for several animals at once.
// Each event inherits the protocol's eventType / product / withdrawal period,
// and interval protocols also stamp nextDueDate so the reminders card updates.
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    const userId = session.user.id;

    const body = await request.json();
    const parsed = applyProtocolSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { protocolId, earTags } = parsed.data;
    const date = parsed.data.date ?? new Date();

    // Owner-scoped protocol.
    const protocolRows = await db
      .select()
      .from(sanitaryProtocol)
      .where(and(eq(sanitaryProtocol.id, protocolId), eq(sanitaryProtocol.userId, userId)))
      .limit(1);
    if (protocolRows.length === 0) return NextResponse.json({ error: 'Protocolo não encontrado' }, { status: 404 });
    const p = protocolRows[0];

    // Keep only ear tags that actually belong to this user (defends the bulk
    // insert against spoofed/stale tags from the client).
    const uniqueTags = [...new Set(earTags)];
    const owned = await db
      .select({ earTag: bovine.earTag })
      .from(bovine)
      .where(and(eq(bovine.userId, userId), inArray(bovine.earTag, uniqueTags)));
    const validTags = owned.map((b) => b.earTag);
    if (validTags.length === 0) {
      return NextResponse.json({ error: 'Nenhum animal válido informado' }, { status: 400 });
    }

    // Interval protocols project the next due date; calendar protocols are
    // recomputed from their campaign months, so leave nextDueDate null.
    let nextDueDate: Date | null = null;
    if (p.scheduleType === 'intervalo' && p.intervalDays != null) {
      const next = atStartOfDay(date);
      next.setDate(next.getDate() + p.intervalDays);
      nextDueDate = next;
    }

    // Idempotency: derive a deterministic id per (protocolId, earTag,
    // application-day) so an offline replay of the SAME application is a safe
    // no-op instead of duplicating every event. The day is normalised to
    // start-of-day so the key is stable regardless of the request timestamp.
    const dayKey = atStartOfDay(date).toISOString().slice(0, 10);
    const rows = validTags.map((earTag) => ({
      id: `prot:${protocolId}:${earTag}:${dayKey}`,
      date,
      eventType: p.eventType,
      productName: p.productName ?? null,
      dose: null,
      batchNumber: null,
      withdrawalDays: p.withdrawalDays ?? null,
      nextDueDate,
      observation: `Protocolo: ${p.name}`,
      bovineEarTag: earTag,
      bovineUserId: userId,
    }));

    // One db.batch(): the neon-http driver has no interactive transactions, but
    // db.batch() runs every statement in a single atomic round-trip, so the
    // bulk insert lands together (or not at all). onConflictDoNothing on the
    // deterministic id makes a replay a no-op rather than a duplicate.
    const statements: unknown[] = [
      db.insert(healthEvent).values(rows).onConflictDoNothing({ target: healthEvent.id }),
    ];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.batch(statements as any);

    return NextResponse.json({ success: true, count: rows.length }, { status: 201 });
  } catch (error) {
    console.error('Falha ao aplicar protocolo sanitário:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
