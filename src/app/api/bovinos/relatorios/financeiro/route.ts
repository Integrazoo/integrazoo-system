import { NextResponse, NextRequest } from 'next/server';
import { db } from '@/db/index';
import { bovine, disposal, healthEvent } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and, sql } from 'drizzle-orm';
import { z } from 'zod';

// ─── Query validation ───────────────────────────────────────────────────────
// Optional sale-date window. With no query string the report covers all
// disposals (unchanged behaviour). When present, dates are coerced and bounds
// validated so ?from=banana / from > to returns a 400 instead of an Invalid
// Date flowing into the period grouping below. The window is applied in-memory
// against the de-duped disposal date so bovines WITHOUT a disposal are still
// listed (with null financials) — a SQL WHERE on disposal.date would drop them.
const financialQuerySchema = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
  .refine((q) => !(q.from && q.to) || q.from <= q.to, {
    message: 'O parâmetro "from" deve ser anterior ou igual a "to".',
    path: ['from'],
  });

// Safety cap on joined rows pulled into memory (bovine × its disposals). Far
// above any realistic single-rancher herd; guards against unbounded loads.
const MAX_JOINED_ROWS = 50000;

// ─── Financial report (Phase 1: prices only) ────────────────────────────────
//
// Mirrors /api/bovinos/relatorios: auth + userId filter, bovine LEFT JOIN
// disposal. Money columns come back from neon-http as STRINGS, so every numeric
// read is wrapped in Number(). Margin = salePrice - acquisitionCost, computed
// ONLY when BOTH terms exist; a NULL term is excluded from totals (never 0).
//
// The response shape is written so a Phase-2 cost sum can slot in (e.g.
// totalCost / a `cost` term in margin) without reshaping the contract.

/** neon-http numeric → number | null (never coerces null/'' to 0). */
function num(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id;

    const parsed = financialQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams),
    );
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Parâmetros inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }
    const { from, to } = parsed.data;

    // bovine LEFT JOIN disposal on the composite (earTag, userId).
    const joinedRows = await db
      .select({
        earTag: bovine.earTag,
        name: bovine.name,
        mark: bovine.mark,
        acquisitionCost: bovine.acquisitionCost,
        disposalId: disposal.id,
        salePrice: disposal.salePrice,
        buyer: disposal.buyer,
        saleWeightKg: disposal.saleWeightKg,
        saleDate: disposal.date,
        reason: disposal.reason,
      })
      .from(bovine)
      .leftJoin(
        disposal,
        and(
          eq(disposal.bovineEarTag, bovine.earTag),
          eq(disposal.bovineUserId, bovine.userId),
        ),
      )
      .where(eq(bovine.userId, userId))
      .limit(MAX_JOINED_ROWS);

    // A bovine may have >1 disposal row; without de-duping its
    // acquisitionCost/salePrice/margin would be double-counted in every
    // rollup and duplicated in perAnimal. Collapse to EXACTLY ONE disposal
    // per bovine — the LATEST by date, then by disposalId as a tiebreaker.
    // (A bovine with no disposal yields a single all-null row, kept as-is.)
    const latestByEarTag = new Map<string, (typeof joinedRows)[number]>();
    for (const r of joinedRows) {
      const existing = latestByEarTag.get(r.earTag);
      if (!existing) {
        latestByEarTag.set(r.earTag, r);
        continue;
      }
      // Prefer the row with a more recent saleDate; if equal/absent, the
      // larger disposalId wins. A real disposal always beats a null one.
      const rTime = r.saleDate ? new Date(r.saleDate).getTime() : -Infinity;
      const eTime = existing.saleDate ? new Date(existing.saleDate).getTime() : -Infinity;
      const isNewer =
        rTime > eTime ||
        (rTime === eTime && String(r.disposalId ?? '') > String(existing.disposalId ?? ''));
      if (isNewer) latestByEarTag.set(r.earTag, r);
    }
    let rows = Array.from(latestByEarTag.values());

    // Sum health/manejo costs per bovine (same userId filter). Costs are stored
    // on health_event.cost (numeric, nullable); a bovine with no cost entries is
    // simply absent from the map (treated as null, never 0, in margin math).
    const healthCostRows = await db
      .select({ earTag: healthEvent.bovineEarTag, total: sql<string | null>`sum(${healthEvent.cost})` })
      .from(healthEvent)
      .where(eq(healthEvent.bovineUserId, userId))
      .groupBy(healthEvent.bovineEarTag);
    const healthCostByEarTag = new Map<string, number>();
    for (const h of healthCostRows) { const n = num(h.total); if (n != null) healthCostByEarTag.set(h.earTag, n); }

    // Apply the optional sale-date window. A disposal outside the window is
    // blanked (its sale fields nulled) rather than dropping the bovine, so the
    // roster of animals is unchanged and only the financial figures shift to
    // the selected period.
    if (from || to) {
      rows = rows.map((r) => {
        if (!r.saleDate) return r;
        const t = new Date(r.saleDate).getTime();
        const inWindow =
          (!from || t >= from.getTime()) && (!to || t <= to.getTime());
        if (inWindow) return r;
        return {
          ...r,
          disposalId: null,
          salePrice: null,
          buyer: null,
          saleWeightKg: null,
          saleDate: null,
          reason: null,
        };
      });
    }

    let totalRevenue = 0;
    let totalAcquisitionCost = 0;
    let totalMargin = 0;
    let totalHealthCost = 0;
    let soldCount = 0;

    // Per-lote (grouped by bovine.mark) and per-period (by disposal.date month).
    const loteMap = new Map<
      string,
      { mark: string; totalIn: number; totalOut: number; healthCost: number; margin: number; count: number }
    >();
    const periodMap = new Map<
      string,
      { month: string; totalIn: number; totalOut: number; healthCost: number; margin: number }
    >();

    const perAnimal = rows.map((r) => {
      const acquisitionCost = num(r.acquisitionCost);
      const salePrice = num(r.salePrice);
      const saleWeightKg = r.saleWeightKg ?? null;
      const healthCost = healthCostByEarTag.get(r.earTag) ?? null;

      // Margin is NET of health/manejo cost, computed only when BOTH price terms
      // exist; otherwise null (rendered as em-dash). A null healthCost counts as 0
      // inside the subtraction (no manejo recorded), but the margin itself stays
      // null unless acquisition AND sale prices are both present.
      const margin =
        acquisitionCost != null && salePrice != null
          ? Number((salePrice - acquisitionCost - (healthCost ?? 0)).toFixed(2))
          : null;

      // ── Overview totals (NULL terms excluded, never treated as 0) ──
      if (salePrice != null) {
        totalRevenue += salePrice;
        soldCount++;
      }
      if (acquisitionCost != null) {
        totalAcquisitionCost += acquisitionCost;
      }
      if (margin != null) {
        totalMargin += margin;
        // Preserve totalMargin = totalRevenue − totalAcquisitionCost − totalHealthCost
        // over margined animals: only accrue health cost where margin was counted.
        totalHealthCost += (healthCost ?? 0);
      }

      // ── Per-lote aggregation (group by mark) ──
      const markKey = r.mark && r.mark.trim() !== '' ? r.mark : 'Sem marca';
      let lote = loteMap.get(markKey);
      if (!lote) {
        lote = { mark: markKey, totalIn: 0, totalOut: 0, healthCost: 0, margin: 0, count: 0 };
        loteMap.set(markKey, lote);
      }
      lote.count++;
      if (acquisitionCost != null) lote.totalIn += acquisitionCost;
      if (salePrice != null) lote.totalOut += salePrice;
      if (margin != null) {
        lote.margin += margin;
        lote.healthCost += (healthCost ?? 0);
      }

      // ── Per-period aggregation (by sale month) ──
      if (r.saleDate) {
        const d = new Date(r.saleDate);
        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        let period = periodMap.get(monthKey);
        if (!period) {
          period = { month: monthKey, totalIn: 0, totalOut: 0, healthCost: 0, margin: 0 };
          periodMap.set(monthKey, period);
        }
        if (acquisitionCost != null) period.totalIn += acquisitionCost;
        if (salePrice != null) period.totalOut += salePrice;
        if (margin != null) {
          period.margin += margin;
          period.healthCost += (healthCost ?? 0);
        }
      }

      return {
        earTag: r.earTag,
        name: r.name,
        mark: r.mark,
        acquisitionCost,
        healthCost,
        salePrice,
        buyer: r.buyer ?? null,
        margin,
        saleDate: r.saleDate ? new Date(r.saleDate).toISOString() : null,
        saleWeightKg,
      };
    });

    const round2 = (n: number) => Number(n.toFixed(2));

    const perLote = Array.from(loteMap.values())
      .map((l) => ({
        mark: l.mark,
        totalIn: round2(l.totalIn),
        totalOut: round2(l.totalOut),
        healthCost: round2(l.healthCost),
        margin: round2(l.margin),
        count: l.count,
      }))
      .sort((a, b) => b.totalOut - a.totalOut);

    const perPeriod = Array.from(periodMap.values())
      .map((p) => ({
        month: p.month,
        totalIn: round2(p.totalIn),
        totalOut: round2(p.totalOut),
        healthCost: round2(p.healthCost),
        margin: round2(p.margin),
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return NextResponse.json({
      overview: {
        totalRevenue: round2(totalRevenue),
        totalAcquisitionCost: round2(totalAcquisitionCost),
        totalHealthCost: round2(totalHealthCost),
        totalMargin: round2(totalMargin),
        soldCount,
      },
      perAnimal: perAnimal.sort((a, b) =>
        a.earTag.localeCompare(b.earTag, undefined, { numeric: true }),
      ),
      perLote,
      perPeriod,
    });
  } catch (error) {
    console.error('Error fetching financial report:', error);
    return NextResponse.json(
      { error: 'Failed to fetch financial report' },
      { status: 500 },
    );
  }
}
