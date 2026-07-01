import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db';
import { disposal, bovine, bovinePaddockMovement, healthEvent } from '@/db/schema';
import { eq, and, desc, count, gte, lte } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { createDisposalSchema, disposalReasonEnum } from '@/lib/models/disposal';
import { computeActiveWithdrawals } from '@/lib/utils/withdrawal';
import { bovineStatusEnum } from '@/lib/models/bovine';
import z, { treeifyError } from 'zod';

type DisposalReason = z.infer<typeof disposalReasonEnum>;
type BovineStatus = z.infer<typeof bovineStatusEnum>;
// A non-empty tuple of batch statements, as db.batch() expects.
type BatchTuple = [BatchItem<'pg'>, ...BatchItem<'pg'>[]];

// Maps a disposal reason to the bovine status it forces. Hoisted here so POST
// and PUT share a single source of truth.
const reasonToStatusMap: Record<DisposalReason, BovineStatus> = {
    venda: 'vendido',
    finalizado: 'finalizado',
    morte: 'morto',
};

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const id = searchParams.get('id');

        const session = await auth.api.getSession({ headers: await headers() });
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
        }

        // If id provided -> single record
        if (id) {
            const result = await db
                .select()
                .from(disposal)
                .where(
                    and(
                        eq(disposal.id, id),
                        eq(disposal.bovineUserId, session.user.id)
                    )
                )
                .limit(1);

            if (result.length === 0) {
                return NextResponse.json({ error: 'Registro não encontrado ou não pertence a este usuário' }, { status: 404 });
            }

            return NextResponse.json(result[0], { status: 200 });
        }

        // List with pagination + optional filters
        const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
        const limit = Math.min(Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10), 100);
        const offset = (page - 1) * limit;

        const earTag = searchParams.get('earTag');
        const startDate = searchParams.get('startDate');
        const endDate = searchParams.get('endDate');

        const conditions: ReturnType<typeof eq>[] = [eq(disposal.bovineUserId, session.user.id)];

        if (earTag) {
            conditions.push(eq(disposal.bovineEarTag, earTag));
        }

        if (startDate) {
            conditions.push(gte(disposal.date, new Date(startDate)));
        }

        if (endDate) {
            const endOfDay = new Date(endDate);
            endOfDay.setHours(23, 59, 59, 999);
            conditions.push(lte(disposal.date, endOfDay));
        }

        const whereClause = and(...conditions);

        const [data, totalResult] = await Promise.all([
            db
                .select()
                .from(disposal)
                .where(whereClause)
                .orderBy(desc(disposal.date))
                .limit(limit)
                .offset(offset),
            db
                .select({ value: count() })
                .from(disposal)
                .where(whereClause),
        ]);

        const totalItems = totalResult[0].value;
        const totalPages = Math.ceil(totalItems / limit);

        const response = {
            data,
            pagination: {
                currentPage: page,
                totalPages,
                totalItems,
                perPage: limit,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1,
            },
        };

        return NextResponse.json(response, { status: 200 });

    } catch (error) {
        console.error("Falha ao buscar saídas:", error);
        return NextResponse.json({ error: 'Erro interno do servidor ao buscar saídas' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
        }

        const body = await request.json();
        const parsed = createDisposalSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({
                error: "Dados inválidos",
                details: treeifyError(parsed.error),
            }, { status: 400 });
        }

        const { bovineEarTag } = parsed.data;

        // verify bovine exists and belongs to user (capture current paddock so
        // the disposal can record an exit movement out of it)
        const existingBovine = await db
            .select({ earTag: bovine.earTag, currentPaddockId: bovine.currentPaddockId })
            .from(bovine)
            .where(and(eq(bovine.earTag, bovineEarTag), eq(bovine.userId, session.user.id)))
            .limit(1);

        if (existingBovine.length === 0) {
            return NextResponse.json({ error: 'Bovino não encontrado ou não pertence a este usuário' }, { status: 404 });
        }

        // Withdrawal (carência) guard: selling or finalizing an animal still
        // inside a withdrawal period risks violating meat/milk residue limits.
        // Death is exempt. The client can override by re-submitting with
        // acknowledgeWithdrawal:true (ignored by the non-strict Zod parse).
        const acknowledge = body?.acknowledgeWithdrawal === true;
        if (!acknowledge && (parsed.data.reason === 'venda' || parsed.data.reason === 'finalizado')) {
            const healthRows = await db
                .select({
                    date: healthEvent.date,
                    withdrawalDays: healthEvent.withdrawalDays,
                    productName: healthEvent.productName,
                    eventType: healthEvent.eventType,
                })
                .from(healthEvent)
                .where(and(
                    eq(healthEvent.bovineEarTag, bovineEarTag),
                    eq(healthEvent.bovineUserId, session.user.id),
                ));

            const active = computeActiveWithdrawals(healthRows, parsed.data.date ?? new Date());
            if (active.length > 0) {
                const w = active[0];
                return NextResponse.json({
                    error: 'Animal em período de carência',
                    code: 'WITHDRAWAL_ACTIVE',
                    withdrawal: {
                        withdrawalEndDate: w.withdrawalEndDate.toISOString().split('T')[0],
                        daysRemaining: w.daysRemaining,
                        productName: w.productName,
                        eventType: w.eventType,
                    },
                }, { status: 409 });
            }
        }

        const previousPaddockId = existingBovine[0].currentPaddockId;

        const toInsertIntoDisposal = {
            date: parsed.data.date,
            observation: parsed.data.observation,
            bovineEarTag: parsed.data.bovineEarTag,
            bovineUserId: session.user.id,
            reason: parsed.data.reason,
            // ── Financial (Phase 1: prices) — numeric col accepts string|number ──
            salePrice: parsed.data.salePrice != null ? String(parsed.data.salePrice) : null,
            buyer: parsed.data.buyer ?? null,
            saleWeightKg: parsed.data.saleWeightKg ?? null,
        };

        //Precisa atualizar o status do bovino quando uma saída é registrada
        //O campo precisa de ser tratado/mapeado para o enum do bovino do banco

        // The neon-http driver has no interactive transactions, but db.batch()
        // runs all statements atomically in a single round-trip — so the status
        // update, the disposal insert, the paddock clear, and the exit-movement
        // log never partially apply.
        //
        // A disposed animal must stop inflating paddock head counts: set
        // currentPaddockId = NULL and, when it was in a paddock, append an exit
        // movement (toPaddockId NULL) to the movement log.
        const statements: BatchItem<'pg'>[] = [
            db
                .update(bovine)
                .set({
                    status: reasonToStatusMap[parsed.data.reason],
                    currentPaddockId: null,
                })
                .where(and(
                    eq(bovine.earTag, parsed.data.bovineEarTag),
                    eq(bovine.userId, session.user.id)
                ))
                .returning(),
            db
                .insert(disposal)
                .values(toInsertIntoDisposal)
                .returning(),
        ];

        if (previousPaddockId) {
            statements.push(
                db.insert(bovinePaddockMovement).values({
                    date: parsed.data.date ?? new Date(),
                    reason: 'outro',
                    observation: 'Saída do rebanho',
                    fromPaddockId: previousPaddockId,
                    toPaddockId: null,
                    bovineEarTag: parsed.data.bovineEarTag,
                    bovineUserId: session.user.id,
                }),
            );
        }

        const [updatedBovine, inserted] = await db.batch(statements as BatchTuple);

        return NextResponse.json({ disposal: inserted[0], updatedBovine: updatedBovine[0] }, { status: 201 });

    } catch (error) {
        console.error("Falha ao criar saída:", error);
        return NextResponse.json({ error: 'Erro interno do servidor ao criar saída' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
        }

        const url = new URL(request.url);
        const id = url.searchParams.get('id');
        if (!id) {
            return NextResponse.json({ error: 'ID é obrigatório para atualização' }, { status: 400 });
        }

        const body = await request.json();
        // allow partial updates of the create schema
        const updateSchema = createDisposalSchema.partial();
        const parsed = updateSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({
                error: "Dados inválidos",
                details: parsed.error.flatten().fieldErrors,
            }, { status: 400 });
        }

        // Ensure the disposal exists and belongs to the user
        const existing = await db
            .select({ id: disposal.id, bovineEarTag: disposal.bovineEarTag, reason: disposal.reason })
            .from(disposal)
            .where(and(eq(disposal.id, id), eq(disposal.bovineUserId, session.user.id)))
            .limit(1);

        if (existing.length === 0) {
            return NextResponse.json({ error: 'Registro não encontrado ou não pertence a este usuário' }, { status: 404 });
        }

        const updateData: Partial<typeof disposal.$inferInsert> = {};
        if (parsed.data.date !== undefined) updateData.date = parsed.data.date;
        if (parsed.data.observation !== undefined) updateData.observation = parsed.data.observation;
        // ── Financial (Phase 1: prices) — must be mapped here or edits drop them ──
        if (parsed.data.salePrice !== undefined) {
            updateData.salePrice = parsed.data.salePrice != null ? String(parsed.data.salePrice) : null;
        }
        if (parsed.data.buyer !== undefined) updateData.buyer = parsed.data.buyer ?? null;
        if (parsed.data.saleWeightKg !== undefined) updateData.saleWeightKg = parsed.data.saleWeightKg ?? null;

        // If user attempts to change bovineEarTag, verify ownership of the new bovine
        if (parsed.data.bovineEarTag) {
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

        // Determine whether a bovine status update is also required.
        let bovineStatusUpdate: BatchItem<'pg'> | null = null;
        if (parsed.data.reason !== undefined) {
            updateData.reason = parsed.data.reason;
            // update bovine status if reason changed
            const status = reasonToStatusMap[parsed.data.reason];
            if (status) {
                bovineStatusUpdate = db
                    .update(bovine)
                    // Keep the disposed animal out of any paddock (idempotent —
                    // the original POST already cleared it and logged the exit).
                    .set({ status, currentPaddockId: null })
                    .where(and(eq(bovine.earTag, updateData.bovineEarTag || existing[0].bovineEarTag), eq(bovine.userId, session.user.id)));
            }
        }

        const disposalUpdate = db
            .update(disposal)
            .set(updateData)
            .where(and(eq(disposal.id, id), eq(disposal.bovineUserId, session.user.id)))
            .returning();

        // The neon-http driver has no interactive transactions, but db.batch()
        // runs all statements atomically in a single round-trip — so the bovine
        // status update and the disposal update never partially apply.
        let updated;
        if (bovineStatusUpdate) {
            const [, disposalResult] = await db.batch([bovineStatusUpdate, disposalUpdate] as BatchTuple);
            updated = disposalResult as Awaited<typeof disposalUpdate>;
        } else {
            updated = await disposalUpdate;
        }

        return NextResponse.json(updated[0], { status: 200 });

    } catch (error) {
        console.error("Falha ao atualizar saída:", error);
        return NextResponse.json({ error: 'Erro interno do servidor ao atualizar saída' }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const session = await auth.api.getSession({ headers: await headers() });
        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
        }

        const searchParams = request.nextUrl.searchParams;
        const id = searchParams.get('id');
        if (!id) {
            return NextResponse.json({ error: 'ID é obrigatório' }, { status: 400 });
        }

        const existing = await db
            .select({ id: disposal.id })
            .from(disposal)
            .where(and(eq(disposal.id, id), eq(disposal.bovineUserId, session.user.id)))
            .limit(1);

        if (existing.length === 0) {
            return NextResponse.json({ error: 'Registro não encontrado ou não pertence a este usuário' }, { status: 404 });
        }

        await db
            .delete(disposal)
            .where(and(eq(disposal.id, id), eq(disposal.bovineUserId, session.user.id)));

        return NextResponse.json({ message: 'Saída deletada com sucesso' }, { status: 200 });

    } catch (error) {
        console.error("Falha ao deletar saída:", error);
        return NextResponse.json({ error: 'Erro interno do servidor ao deletar saída' }, { status: 500 });
    }
}
