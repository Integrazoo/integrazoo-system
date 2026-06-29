import { NextResponse } from 'next/server';
import { db } from '@/db/index';
import { bovine, disposal } from '@/db/schema';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { eq, and } from 'drizzle-orm';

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

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id;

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
      .where(eq(bovine.userId, userId));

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
    const rows = Array.from(latestByEarTag.values());

    let totalRevenue = 0;
    let totalAcquisitionCost = 0;
    let totalMargin = 0;
    let soldCount = 0;

    // Per-lote (grouped by bovine.mark) and per-period (by disposal.date month).
    const loteMap = new Map<
      string,
      { mark: string; totalIn: number; totalOut: number; margin: number; count: number }
    >();
    const periodMap = new Map<
      string,
      { month: string; totalIn: number; totalOut: number; margin: number }
    >();

    const perAnimal = rows.map((r) => {
      const acquisitionCost = num(r.acquisitionCost);
      const salePrice = num(r.salePrice);
      const saleWeightKg = r.saleWeightKg ?? null;

      // Margin only when BOTH terms exist; otherwise null (rendered as em-dash).
      const margin =
        acquisitionCost != null && salePrice != null
          ? Number((salePrice - acquisitionCost).toFixed(2))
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
      }

      // ── Per-lote aggregation (group by mark) ──
      const markKey = r.mark && r.mark.trim() !== '' ? r.mark : 'Sem marca';
      let lote = loteMap.get(markKey);
      if (!lote) {
        lote = { mark: markKey, totalIn: 0, totalOut: 0, margin: 0, count: 0 };
        loteMap.set(markKey, lote);
      }
      lote.count++;
      if (acquisitionCost != null) lote.totalIn += acquisitionCost;
      if (salePrice != null) lote.totalOut += salePrice;
      if (margin != null) lote.margin += margin;

      // ── Per-period aggregation (by sale month) ──
      if (r.saleDate) {
        const d = new Date(r.saleDate);
        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        let period = periodMap.get(monthKey);
        if (!period) {
          period = { month: monthKey, totalIn: 0, totalOut: 0, margin: 0 };
          periodMap.set(monthKey, period);
        }
        if (acquisitionCost != null) period.totalIn += acquisitionCost;
        if (salePrice != null) period.totalOut += salePrice;
        if (margin != null) period.margin += margin;
      }

      return {
        earTag: r.earTag,
        name: r.name,
        mark: r.mark,
        acquisitionCost,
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
        margin: round2(l.margin),
        count: l.count,
      }))
      .sort((a, b) => b.totalOut - a.totalOut);

    const perPeriod = Array.from(periodMap.values())
      .map((p) => ({
        month: p.month,
        totalIn: round2(p.totalIn),
        totalOut: round2(p.totalOut),
        margin: round2(p.margin),
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return NextResponse.json({
      overview: {
        totalRevenue: round2(totalRevenue),
        totalAcquisitionCost: round2(totalAcquisitionCost),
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
