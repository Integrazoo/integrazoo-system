import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db';
import { bovine, weighing } from '@/db/schema';
import { eq, and, desc, count, gte, lte } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { weighingZodSchema } from '@/lib/models/wheaning';

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
        const limit = Math.min(Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10), 100);
        const offset = (page - 1) * limit;

        const earTag = searchParams.get('earTag');
        const startDate = searchParams.get('startDate');
        const endDate = searchParams.get('endDate');

        const session = await auth.api.getSession({
            headers: await headers()
        });

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
        }

        const conditions = [
            eq(weighing.bovineUserId, session.user.id)
        ];

        // Adiciona o filtro de brinco APENAS se ele for fornecido
        if (earTag) {
            conditions.push(eq(weighing.bovineEarTag, earTag));
        }

        if (startDate) {
            conditions.push(gte(weighing.date, new Date(startDate)));
        }

        if (endDate) {
            const endOfDay = new Date(endDate);
            endOfDay.setHours(23, 59, 59, 999);
            conditions.push(lte(weighing.date, endOfDay));
        }

        const whereClause = and(...conditions);

        // --- Execução das Queries ---
        const [data, totalResult] = await Promise.all([
            db
                .select()
                .from(weighing)
                .where(whereClause)
                .orderBy(desc(weighing.date))
                .limit(limit)
                .offset(offset),
            db
                .select({ value: count() })
                .from(weighing)
                .where(whereClause),
        ]);

        const totalItems = totalResult[0].value;
        const totalPages = Math.ceil(totalItems / limit);

        // --- Formatação da Resposta ---
        const response = {
            data: data,
            pagination: {
                currentPage: page,
                totalPages: totalPages,
                totalItems: totalItems,
                perPage: limit,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1,
            },
        };

        return NextResponse.json(response, { status: 200 });

    } catch (error) {
        console.error("Falha ao buscar pesagens:", error);
        return NextResponse.json(
            { error: 'Erro interno do servidor ao buscar pesagens' },
            { status: 500 }
        );
    }
}


export async function POST(request: Request) {
    try {
        const session = await auth.api.getSession({
            headers: await headers(),
        });

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
        }

        const body = await request.json();
        
        const validatedWeighingResult = weighingZodSchema.safeParse(body);

        if (!validatedWeighingResult.success) {
            return NextResponse.json(
                {
                    error: "Dados inválidos",
                    details: validatedWeighingResult.error.flatten().fieldErrors,
                },
                { status: 400 }
            );
        }

        const { bovineEarTag, id: providedId, ...validatedWeighing } = validatedWeighingResult.data;


        const existingBovine = await db
            .select({ earTag: bovine.earTag })
            .from(bovine)
            .where(and(eq(bovine.earTag, bovineEarTag), eq(bovine.userId, session.user.id)))
            .limit(1);

        if (existingBovine.length === 0) {
            return NextResponse.json({ error: 'Bovino não encontrado ou não pertence a este usuário' }, { status: 404 });
        }

        // Idempotency: reuse the client-settable PK so a replayed offline request
        // is a safe no-op instead of inserting a duplicate.
        const id = providedId ?? crypto.randomUUID();

        const dataToInsert = {
            id,
            date: validatedWeighing.date,
            weightKG: validatedWeighing.weightKG,
            bovineEarTag: bovineEarTag,
            bovineUserId: session.user.id,
        };

        await db
            .insert(weighing)
            .values(dataToInsert)
            .onConflictDoNothing({ target: weighing.id });

        // Re-SELECT by (id AND bovineUserId) so a lost-response retry still
        // returns a clean, owner-scoped row.
        const persisted = await db
            .select()
            .from(weighing)
            .where(and(eq(weighing.id, id), eq(weighing.bovineUserId, session.user.id)))
            .limit(1);

        if (persisted.length === 0) {
            return NextResponse.json({ error: 'Falha ao persistir pesagem' }, { status: 500 });
        }

        return NextResponse.json(persisted[0], { status: 201 });

    } catch (error) {
        console.error("Falha ao criar pesagem:", error);
        return NextResponse.json(
            { error: 'Erro interno do servidor ao criar pesagem' },
            { status: 500 }
        );
    }
}


export async function DELETE(request: NextRequest) {
    try {
        // 1. Autenticação do usuário
        const session = await auth.api.getSession({
            headers: await headers(),
        });

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
        }

        const searchParams = request.nextUrl.searchParams;
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'ID da pesagem é obrigatório' }, { status: 400 });
        }
        


        const existingWeighing = await db
            .select({ id: weighing.id })
            .from(weighing)
            .where(
                and(
                    eq(weighing.id, id),
                    eq(weighing.bovineUserId, session.user.id)
                )
            )
            .limit(1);

        if (existingWeighing.length === 0) {
            return NextResponse.json({ error: 'Pesagem não encontrada ou não pertence a este usuário' }, { status: 404 });
        }

        await db
            .delete(weighing)
            .where(and(eq(weighing.id, id), eq(weighing.bovineUserId, session.user.id)));

        return NextResponse.json({ message: 'Pesagem deletada com sucesso' }, { status: 200 });

    } catch (error) {
        console.error("Falha ao deletar pesagem:", error);
        return NextResponse.json(
            { error: 'Erro interno do servidor ao deletar pesagem' },
            { status: 500 }
        );
    }
}

export async function PUT(request: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
        }

        const url = new URL((request as any).url);
        const id = url.searchParams.get('id');
        if (!id) {
            return NextResponse.json({ error: 'ID é obrigatório para atualização' }, { status: 400 });
        }

        const body = await request.json();
        const updateSchema = weighingZodSchema.partial();
        const parsed = updateSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: 'Dados inválidos', details: parsed.error.flatten().fieldErrors }, { status: 400 });
        }

        // Verify weighing exists and belongs to user
        const existing = await db
            .select({ id: weighing.id })
            .from(weighing)
            .where(and(eq(weighing.id, id), eq(weighing.bovineUserId, session.user.id)))
            .limit(1);

        if (existing.length === 0) {
            return NextResponse.json({ error: 'Registro não encontrado ou não pertence a este usuário' }, { status: 404 });
        }

        const updateData: any = {};
        if (parsed.data.date !== undefined) updateData.date = parsed.data.date;
        if (parsed.data.weightKG !== undefined) updateData.weightKG = parsed.data.weightKG;

        // If user attempts to change bovineEarTag, verify ownership of the new bovine
        if (parsed.data.bovineEarTag !== undefined) {
            const checkBovine = await db
                .select({ earTag: bovine.earTag })
                .from(bovine)
                .where(and(eq(bovine.earTag, parsed.data.bovineEarTag), eq(bovine.userId, session.user.id)))
                .limit(1);

            if (checkBovine.length === 0) {
                return NextResponse.json({ error: 'Bovino novo não encontrado ou não pertence a este usuário' }, { status: 404 });
            }

            updateData.bovineEarTag = parsed.data.bovineEarTag;
        }

        const updated = await db
            .update(weighing)
            .set(updateData)
            .where(and(eq(weighing.id, id), eq(weighing.bovineUserId, session.user.id)))
            .returning();

        return NextResponse.json(updated[0], { status: 200 });
    } catch (error) {
        console.error('Falha ao atualizar pesagem:', error);
        return NextResponse.json({ error: 'Erro interno do servidor ao atualizar pesagem' }, { status: 500 });
    }
}