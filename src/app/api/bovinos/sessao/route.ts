import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq, and } from "drizzle-orm";

import { db } from "@/db/index";
import { bovine, weighing, batchCommit } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  batchSessaoZodSchema,
  weighingZodSchema,
  MAX_BATCH_SESSAO_ENTRIES,
} from "@/lib/models/wheaning";

interface EntryError {
  clientRef: string;
  earTag?: string;
  reason: string;
}

/**
 * POST /api/bovinos/sessao
 * Body: { idempotencyKey: string, entries: Array<{ clientRef, type, ... }> }
 *
 * Batch / chute-day entry. Phase 1 handles type:'weighing' only, but the entry
 * payload is a discriminated union on `type` so Phase 2 can add 'health' with
 * zero rework here.
 *
 * Idempotency: the client-supplied idempotencyKey is recorded in batch_commit
 * inside the same db.batch() that inserts the rows. A replayed request whose
 * key already exists for this user short-circuits and returns created:0
 * WITHOUT re-inserting anything.
 *
 * Returns the same summary shape the CSV import already uses:
 *   { summary: { total, created, errors }, errors: [{ clientRef, earTag, reason }] }
 */
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = session.user.id;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Corpo da requisição inválido." },
        { status: 400 },
      );
    }

    // Validate the envelope (idempotencyKey + entries). Cap / emptiness are
    // enforced by the schema (min 1, max MAX_BATCH_SESSAO_ENTRIES) -> 400.
    const parsedEnvelope = batchSessaoZodSchema.safeParse(body);
    if (!parsedEnvelope.success) {
      const messages = parsedEnvelope.error.issues
        .map((iss) => iss.message)
        .filter((m, i, arr) => arr.indexOf(m) === i)
        .join(" ");
      return NextResponse.json(
        {
          error:
            messages ||
            `Sessão inválida (limite de ${MAX_BATCH_SESSAO_ENTRIES} entradas).`,
        },
        { status: 400 },
      );
    }

    const { idempotencyKey, entries } = parsedEnvelope.data;
    const total = entries.length;

    // Idempotent short-circuit: if this key was already committed by this user,
    // do NOT re-insert. Return the prior-style summary (created:0).
    const priorCommit = await db
      .select({ id: batchCommit.id })
      .from(batchCommit)
      .where(and(eq(batchCommit.id, idempotencyKey), eq(batchCommit.userId, userId)))
      .limit(1);

    if (priorCommit.length > 0) {
      return NextResponse.json(
        {
          summary: { total, created: 0, errors: 0 },
          errors: [],
        },
        { status: 200 },
      );
    }

    // Load the user's existing ear tags ONCE for ownership/existence checks
    // (same pattern as the CSV import route).
    const existing = await db
      .select({ earTag: bovine.earTag })
      .from(bovine)
      .where(eq(bovine.userId, userId));
    const existingTags = new Set(existing.map((e) => e.earTag));

    const errors: EntryError[] = [];
    type WeighingInsert = typeof weighing.$inferInsert;
    const weighingRows: WeighingInsert[] = [];

    for (const entry of entries) {
      // Phase 1: only 'weighing'. The discriminated union guarantees `type`
      // is a known member; any future type lands here for its own handling.
      if (entry.type === "weighing") {
        // Re-validate the weighing payload with the canonical schema so the
        // batch path enforces exactly the same rules as the single POST.
        const parsed = weighingZodSchema.safeParse({
          bovineEarTag: entry.bovineEarTag,
          weightKG: entry.weightKG,
          date: entry.date ?? new Date(),
        });

        if (!parsed.success) {
          const reason = parsed.error.issues
            .map((iss) => iss.message)
            .filter((m, i, arr) => arr.indexOf(m) === i)
            .join(" ");
          errors.push({
            clientRef: entry.clientRef,
            earTag: entry.bovineEarTag,
            reason: reason || "Dados inválidos.",
          });
          continue;
        }

        const data = parsed.data;

        if (!existingTags.has(data.bovineEarTag)) {
          errors.push({
            clientRef: entry.clientRef,
            earTag: data.bovineEarTag,
            reason: "Bovino não encontrado ou não pertence a este usuário.",
          });
          continue;
        }

        weighingRows.push({
          id: crypto.randomUUID(),
          date: data.date,
          weightKG: data.weightKG,
          bovineEarTag: data.bovineEarTag,
          bovineUserId: userId,
        });
      }
    }

    // One db.batch(): insert all valid weighing rows PLUS the batch_commit
    // ledger row. The neon-http driver has no interactive transactions, but
    // db.batch() runs every statement in a single atomic round-trip, so the
    // committed key and the inserted rows land together (or not at all).
    //
    // CRITICAL: only burn the idempotency key when at least one row was
    // actually created. An all-error commit (e.g. every ear tag missing
    // because the herd mirror was stale) must NOT record the key — otherwise
    // every offline retry of the SAME key would short-circuit at the
    // priorCommit check above and the operator could never get those rows in,
    // and the dropped errors would report "0 erros" on replay.
    let created = 0;
    if (weighingRows.length > 0) {
      const statements: unknown[] = [
        db.insert(weighing).values(weighingRows),
        db.insert(batchCommit).values({ id: idempotencyKey, userId }),
      ];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await db.batch(statements as any);
      created = weighingRows.length;
    }

    return NextResponse.json(
      {
        summary: { total, created, errors: errors.length },
        errors,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to process batch session:", error);
    return NextResponse.json(
      { error: "Falha ao processar a sessão. Nenhum dado foi alterado." },
      { status: 500 },
    );
  }
}
