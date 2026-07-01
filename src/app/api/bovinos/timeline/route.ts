import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db';
import { bovine, weighing, reproductiveEvent, healthEvent, disposal } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import type { TimelineEvent } from '@/lib/models/timeline';

// Per-source cap so an animal with a very long history can't load unbounded
// rows into memory. Each source is ordered by date DESC and capped at the most
// recent MAX_PER_SOURCE; the assembled events are re-sorted ASC for display.
// Generous enough that no realistic single-animal timeline is truncated.
const MAX_PER_SOURCE = 1000;

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const earTag = request.nextUrl.searchParams.get('earTag');
    if (!earTag) {
      return NextResponse.json({ error: 'O parâmetro earTag é obrigatório' }, { status: 400 });
    }

    const userId = session.user.id;

    const [bovineRecord, weighings, reproEvents, healthEvents, disposals] = await Promise.all([
      db.select().from(bovine).where(and(eq(bovine.earTag, earTag), eq(bovine.userId, userId))).limit(1),
      db.select().from(weighing).where(and(eq(weighing.bovineEarTag, earTag), eq(weighing.bovineUserId, userId))).orderBy(desc(weighing.date)).limit(MAX_PER_SOURCE),
      db.select().from(reproductiveEvent).where(and(eq(reproductiveEvent.bovineEarTag, earTag), eq(reproductiveEvent.bovineUserId, userId))).orderBy(desc(reproductiveEvent.date)).limit(MAX_PER_SOURCE),
      db.select().from(healthEvent).where(and(eq(healthEvent.bovineEarTag, earTag), eq(healthEvent.bovineUserId, userId))).orderBy(desc(healthEvent.date)).limit(MAX_PER_SOURCE),
      db.select().from(disposal).where(and(eq(disposal.bovineEarTag, earTag), eq(disposal.bovineUserId, userId))).orderBy(desc(disposal.date)).limit(MAX_PER_SOURCE),
    ]);

    if (bovineRecord.length === 0) {
      return NextResponse.json({ error: 'Bovino não encontrado' }, { status: 404 });
    }

    const b = bovineRecord[0];
    const events: TimelineEvent[] = [];

    // Birth event
    if (b.dateOfBirth) {
      events.push({
        id: 'birth',
        date: new Date(b.dateOfBirth),
        category: 'birth',
        title: 'Nascimento',
        description: b.weightInBirthKG ? `Peso ao nascer: ${b.weightInBirthKG} kg` : undefined,
        metadata: { weightInBirthKG: b.weightInBirthKG ?? null },
      });
    }

    // Weighing events
    for (const w of weighings) {
      events.push({
        id: w.id,
        date: new Date(w.date),
        category: 'weighing',
        title: 'Pesagem',
        description: `${w.weightKG} kg`,
        metadata: { weightKG: w.weightKG },
      });
    }

    // Reproductive events
    const reproTitleMap: Record<string, string> = {
      'inseminação': 'Inseminação',
      'monta': 'Monta',
      'diagnóstico de gestação': 'Diagnóstico de Gestação',
      'parto': 'Parto',
    };
    for (const r of reproEvents) {
      events.push({
        id: r.id,
        date: new Date(r.date),
        category: 'reproductive',
        title: reproTitleMap[r.eventType] ?? r.eventType,
        description: r.result && r.result !== 'na' ? r.result : undefined,
        metadata: {
          eventType: r.eventType,
          result: r.result ?? null,
          bullEarTag: r.bullEarTag ?? null,
          observation: r.observation ?? null,
        },
      });
    }

    // Health events
    const healthTitleMap: Record<string, string> = {
      'vacinação': 'Vacinação',
      'vermifugação': 'Vermifugação',
      'tratamento': 'Tratamento',
      'exame': 'Exame',
      'consulta veterinária': 'Consulta Veterinária',
      'outro': 'Evento Sanitário',
    };
    for (const h of healthEvents) {
      events.push({
        id: h.id,
        date: new Date(h.date),
        category: 'health',
        title: healthTitleMap[h.eventType] ?? h.eventType,
        description: h.productName ?? undefined,
        metadata: {
          eventType: h.eventType,
          productName: h.productName ?? null,
          dose: h.dose ?? null,
          batchNumber: h.batchNumber ?? null,
          withdrawalDays: h.withdrawalDays ?? null,
          nextDueDate: h.nextDueDate ?? null,
          observation: h.observation ?? null,
        },
      });
    }

    // Disposal events
    const disposalTitleMap: Record<string, string> = {
      'venda': 'Saída por Venda',
      'finalizado': 'Encerramento',
      'morte': 'Óbito',
    };
    for (const d of disposals) {
      events.push({
        id: d.id,
        date: new Date(d.date),
        category: 'disposal',
        title: disposalTitleMap[d.reason] ?? 'Saída',
        description: d.observation ?? undefined,
        metadata: {
          reason: d.reason,
          observation: d.observation ?? null,
        },
      });
    }

    events.sort((a, b) => a.date.getTime() - b.date.getTime());

    return NextResponse.json({ data: events }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/bovinos/timeline]', error);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
