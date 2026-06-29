import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db/index';
import { bovine, reproductiveEvent } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and, or, ilike, lte, count } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10), 100);
    const offset = (page - 1) * limit;
    const search = searchParams.get('search');

    // Cutoff: born 36+ months ago
    const today = new Date();
    const cutoff = new Date(today.getFullYear() - 3, today.getMonth(), today.getDate());
    const cutoffStr = cutoff.toISOString().split('T')[0];

    const conditions: ReturnType<typeof eq>[] = [
      eq(bovine.userId, session.user.id),
      eq(bovine.sex, 'fêmea'),
      eq(bovine.status, 'ativo'),
      lte(bovine.dateOfBirth, cutoffStr),
    ];

    if (search) {
      conditions.push(
        or(
          ilike(bovine.earTag, `%${search}%`),
          ilike(bovine.name, `%${search}%`),
        ) as ReturnType<typeof eq>,
      );
    }

    const whereClause = and(...conditions);

    const [countResult, data] = await Promise.all([
      db.select({ value: count() }).from(bovine).where(whereClause),
      db
        .select({
          earTag: bovine.earTag,
          name: bovine.name,
          breed: bovine.breed,
          dateOfBirth: bovine.dateOfBirth,
          eventCount: count(reproductiveEvent.id),
        })
        .from(bovine)
        .leftJoin(
          reproductiveEvent,
          and(
            eq(reproductiveEvent.bovineEarTag, bovine.earTag),
            eq(reproductiveEvent.bovineUserId, bovine.userId),
          ),
        )
        .where(whereClause)
        .groupBy(
          bovine.earTag,
          bovine.userId,
          bovine.name,
          bovine.breed,
          bovine.dateOfBirth,
        )
        .orderBy(bovine.earTag)
        .limit(limit)
        .offset(offset),
    ]);

    const totalItems = countResult[0].value;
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
    console.error('Falha ao buscar matrizes:', error);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
