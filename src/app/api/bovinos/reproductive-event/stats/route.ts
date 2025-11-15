import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db';
import { reproductiveEvent, bovine } from '@/db/schema';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { eq, and, count } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const earTag = searchParams.get('earTag');

    if (!earTag) return NextResponse.json({ error: 'earTag obrigatório' }, { status: 400 });

    // Pregnancy rate for a single bovine
    const [inseminationsRes, positivesRes] = await Promise.all([
      db.select({ value: count() })
        .from(reproductiveEvent)
        .where(and(eq(reproductiveEvent.bovineUserId, session.user.id), eq(reproductiveEvent.bovineEarTag, earTag), eq(reproductiveEvent.eventType, 'inseminação'))),
      db.select({ value: count() })
        .from(reproductiveEvent)
        .where(and(eq(reproductiveEvent.bovineUserId, session.user.id), eq(reproductiveEvent.bovineEarTag, earTag), eq(reproductiveEvent.result, 'positiva'))),
    ]);

    const inseminations = inseminationsRes[0]?.value || 0;
    const positives = positivesRes[0]?.value || 0;
    const pregnancyRate = inseminations > 0 ? Number(((positives / inseminations) * 100).toFixed(1)) : null;

    // IEP - list of intervals between parto events
    const partos = await db.select({ id: reproductiveEvent.id, date: reproductiveEvent.date })
      .from(reproductiveEvent)
      .where(and(eq(reproductiveEvent.bovineUserId, session.user.id), eq(reproductiveEvent.bovineEarTag, earTag), eq(reproductiveEvent.eventType, 'parto')))
      .orderBy(reproductiveEvent.date);

    const partoDates = partos.map((p: any) => new Date(p.date));
    const intervalsDays: number[] = [];
    for (let i = 1; i < partoDates.length; i++) {
      intervalsDays.push(Math.round((partoDates[i].getTime() - partoDates[i - 1].getTime()) / (1000 * 60 * 60 * 24)));
    }

    // IPP - date of first parto minus date of birth
    const firstPartoDate = partoDates.length > 0 ? partoDates[0] : null;
    const bovineRes = await db.select({ earTag: bovine.earTag, dateOfBirth: bovine.dateOfBirth }).from(bovine).where(and(eq(bovine.userId, session.user.id), eq(bovine.earTag, earTag))).limit(1);
    const dateOfBirth = bovineRes[0]?.dateOfBirth ? new Date(bovineRes[0].dateOfBirth) : null;
    const ippDays = (firstPartoDate && dateOfBirth && firstPartoDate > dateOfBirth) ? Math.round((firstPartoDate.getTime() - dateOfBirth.getTime()) / (1000 * 60 * 60 * 24)) : null;

    return NextResponse.json({ pregnancyRate, intervalsDays, ippDays, partoDates });
  } catch (error) {
    console.error('Error fetching bovine reproductive stats:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
