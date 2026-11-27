import { eq } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

import { db } from "@/db";
import {
  bovine,
  bovinePaddockMovement,
  disposal,
  healthEvent,
  paddock,
  reproductiveEvent,
  sanitaryProtocol,
  weighing,
} from "@/db/schema";

import {
  BACKUP_TABLE_KEYS,
  type AccountBackup,
  type BackupTableKey,
} from "./format";

export type ImportMode = "mesclar" | "substituir";
export const IMPORT_MODES: ImportMode[] = ["mesclar", "substituir"];

export type ImportSummary = Record<BackupTableKey, { created: number; skipped: number }>;

/**
 * Rows per INSERT statement. The widest table (bovine, ~25 columns) stays far
 * below Postgres' 65 535 bind-parameter limit at this size.
 */
const INSERT_CHUNK = 500;

function emptySummary(): ImportSummary {
  return Object.fromEntries(
    BACKUP_TABLE_KEYS.map((k) => [k, { created: 0, skipped: 0 }]),
  ) as ImportSummary;
}

/**
 * Write a validated backup into the user's account.
 *
 * - Every id is re-minted (they are global primary keys); paddock ids are
 *   re-linked through an old→new map.
 * - "mesclar" never touches existing rows: paddocks are matched by name
 *   (unique per user) and reused, protocols with an existing name are skipped,
 *   and an animal whose ear tag already exists is skipped together with all of
 *   its events and movements from the file.
 * - "substituir" deletes the user's animals (cascading to their events and
 *   movements), paddocks and protocols, then inserts the file.
 *
 * Everything runs in ONE db.batch(), which neon-http executes atomically:
 * either the whole import lands or nothing changes.
 *
 * The caller must have validated the backup with accountBackupSchema and
 * validateBackupReferences.
 */
export async function importAccountBackup(
  userId: string,
  backup: AccountBackup,
  mode: ImportMode,
): Promise<ImportSummary> {
  const data = backup.data;
  const summary = emptySummary();
  const statements: unknown[] = [];

  const existingTags = new Set<string>();
  const existingPaddockIdByName = new Map<string, string>();
  const existingProtocolNames = new Set<string>();

  if (mode === "mesclar") {
    const [tags, paddocks, protocols] = await Promise.all([
      db.select({ earTag: bovine.earTag }).from(bovine).where(eq(bovine.userId, userId)),
      db
        .select({ id: paddock.id, name: paddock.name })
        .from(paddock)
        .where(eq(paddock.userId, userId)),
      db
        .select({ name: sanitaryProtocol.name })
        .from(sanitaryProtocol)
        .where(eq(sanitaryProtocol.userId, userId)),
    ]);
    tags.forEach((t) => existingTags.add(t.earTag));
    paddocks.forEach((p) => existingPaddockIdByName.set(p.name, p.id));
    protocols.forEach((p) => existingProtocolNames.add(p.name));
  } else {
    // Animals first: the cascade removes their events and movements, and
    // clears the bovine→paddock references before paddocks go.
    statements.push(
      db.delete(bovine).where(eq(bovine.userId, userId)),
      db.delete(paddock).where(eq(paddock.userId, userId)),
      db.delete(sanitaryProtocol).where(eq(sanitaryProtocol.userId, userId)),
    );
  }

  // ── paddocks ──
  const paddockIdMap = new Map<string, string>();
  const paddockRows: (typeof paddock.$inferInsert)[] = [];
  for (const p of data.paddocks) {
    const existingId = existingPaddockIdByName.get(p.name);
    if (existingId) {
      paddockIdMap.set(p.id, existingId);
      summary.paddocks.skipped++;
      continue;
    }
    const id = crypto.randomUUID();
    paddockIdMap.set(p.id, id);
    paddockRows.push({ ...p, id, userId });
  }
  const mapPaddock = (id: string | null) => (id == null ? null : paddockIdMap.get(id) ?? null);

  // ── protocols ──
  const protocolRows: (typeof sanitaryProtocol.$inferInsert)[] = [];
  for (const p of data.sanitaryProtocols) {
    if (existingProtocolNames.has(p.name)) {
      summary.sanitaryProtocols.skipped++;
      continue;
    }
    protocolRows.push({ ...p, id: crypto.randomUUID(), userId });
  }

  // ── animals ──
  const importedTags = new Set<string>();
  const bovineRows: (typeof bovine.$inferInsert)[] = [];
  for (const b of data.bovines) {
    if (existingTags.has(b.earTag)) {
      summary.bovines.skipped++;
      continue;
    }
    importedTags.add(b.earTag);
    bovineRows.push({ ...b, currentPaddockId: mapPaddock(b.currentPaddockId), userId });
  }

  // ── per-animal history: only for animals that are being imported ──
  function childRows<T extends { id: string; bovineEarTag: string }, R>(
    key: BackupTableKey,
    rows: T[],
    build: (row: T, id: string) => R,
  ): R[] {
    const out: R[] = [];
    for (const row of rows) {
      if (!importedTags.has(row.bovineEarTag)) {
        summary[key].skipped++;
        continue;
      }
      out.push(build(row, crypto.randomUUID()));
    }
    return out;
  }

  const weighingRows = childRows("weighings", data.weighings, (r, id) => ({
    ...r,
    id,
    bovineUserId: userId,
  }));
  const disposalRows = childRows("disposals", data.disposals, (r, id) => ({
    ...r,
    id,
    bovineUserId: userId,
  }));
  const reproductiveRows = childRows("reproductiveEvents", data.reproductiveEvents, (r, id) => ({
    ...r,
    id,
    bovineUserId: userId,
  }));
  const healthRows = childRows("healthEvents", data.healthEvents, (r, id) => ({
    ...r,
    id,
    bovineUserId: userId,
  }));
  const movementRows = childRows("movements", data.movements, (r, id) => ({
    ...r,
    id,
    fromPaddockId: mapPaddock(r.fromPaddockId),
    toPaddockId: mapPaddock(r.toPaddockId),
    bovineUserId: userId,
  }));

  // Insert order respects foreign keys: paddocks → animals → history.
  const inserts: [BackupTableKey, PgTable, Record<string, unknown>[]][] = [
    ["paddocks", paddock, paddockRows],
    ["sanitaryProtocols", sanitaryProtocol, protocolRows],
    ["bovines", bovine, bovineRows],
    ["weighings", weighing, weighingRows],
    ["disposals", disposal, disposalRows],
    ["reproductiveEvents", reproductiveEvent, reproductiveRows],
    ["healthEvents", healthEvent, healthRows],
    ["movements", bovinePaddockMovement, movementRows],
  ];
  for (const [key, table, rows] of inserts) {
    summary[key].created = rows.length;
    for (let i = 0; i < rows.length; i += INSERT_CHUNK) {
      statements.push(db.insert(table).values(rows.slice(i, i + INSERT_CHUNK)));
    }
  }

  if (statements.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.batch(statements as any);
  }

  return summary;
}
