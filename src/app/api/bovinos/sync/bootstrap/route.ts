import { NextResponse } from 'next/server';
import { db } from '@/db';
import { bovine } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';

/**
 * GET /api/bovinos/sync/bootstrap
 *
 * userId-scoped, unpaginated projection of the whole herd for seeding offline
 * search. Returns a lean [{ earTag, name, sex, status }] list.
 */
export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const data = await db
      .select({
        earTag: bovine.earTag,
        name: bovine.name,
        sex: bovine.sex,
        status: bovine.status,
      })
      .from(bovine)
      .where(eq(bovine.userId, session.user.id));

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error('Falha ao carregar bootstrap de sincronização:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
