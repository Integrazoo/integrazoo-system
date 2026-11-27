import { asc, eq } from "drizzle-orm";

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

import { BACKUP_FORMAT, BACKUP_VERSION, type AccountBackup } from "./format";

/** Drop the owner columns so the file can be imported into any account. */
function omitOwner<T extends Record<string, unknown>>(
  row: T,
  ...keys: (keyof T)[]
): Omit<T, (typeof keys)[number]> {
  const copy = { ...row };
  for (const k of keys) delete copy[k];
  return copy;
}

/**
 * Read every herd record the user owns. All queries filter by userId; the
 * result carries no userId / bovineUserId.
 */
export async function buildAccountBackup(userId: string): Promise<AccountBackup> {
  const [
    paddocks,
    protocols,
    bovines,
    weighings,
    disposals,
    reproductiveEvents,
    healthEvents,
    movements,
  ] = await Promise.all([
    db.select().from(paddock).where(eq(paddock.userId, userId)).orderBy(asc(paddock.name)),
    db
      .select()
      .from(sanitaryProtocol)
      .where(eq(sanitaryProtocol.userId, userId))
      .orderBy(asc(sanitaryProtocol.createdAt)),
    db.select().from(bovine).where(eq(bovine.userId, userId)).orderBy(asc(bovine.earTag)),
    db
      .select()
      .from(weighing)
      .where(eq(weighing.bovineUserId, userId))
      .orderBy(asc(weighing.date)),
    db
      .select()
      .from(disposal)
      .where(eq(disposal.bovineUserId, userId))
      .orderBy(asc(disposal.date)),
    db
      .select()
      .from(reproductiveEvent)
      .where(eq(reproductiveEvent.bovineUserId, userId))
      .orderBy(asc(reproductiveEvent.date)),
    db
      .select()
      .from(healthEvent)
      .where(eq(healthEvent.bovineUserId, userId))
      .orderBy(asc(healthEvent.date)),
    db
      .select()
      .from(bovinePaddockMovement)
      .where(eq(bovinePaddockMovement.bovineUserId, userId))
      .orderBy(asc(bovinePaddockMovement.date)),
  ]);

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date(),
    data: {
      paddocks: paddocks.map((r) => omitOwner(r, "userId")),
      sanitaryProtocols: protocols.map((r) => omitOwner(r, "userId")),
      bovines: bovines.map((r) => omitOwner(r, "userId")),
      weighings: weighings.map((r) => omitOwner(r, "bovineUserId")),
      disposals: disposals.map((r) => omitOwner(r, "bovineUserId")),
      reproductiveEvents: reproductiveEvents.map((r) => omitOwner(r, "bovineUserId")),
      healthEvents: healthEvents.map((r) => omitOwner(r, "bovineUserId")),
      movements: movements.map((r) => omitOwner(r, "bovineUserId")),
    },
  };
}
