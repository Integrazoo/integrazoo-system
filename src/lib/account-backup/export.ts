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

// Drop the owner columns so the file can be imported into any account.
const withoutUserId = <T extends { userId: string }>({ userId: _owner, ...rest }: T) => rest;
const withoutBovineUserId = <T extends { bovineUserId: string }>({
  bovineUserId: _owner,
  ...rest
}: T) => rest;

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
      paddocks: paddocks.map(withoutUserId),
      sanitaryProtocols: protocols.map(withoutUserId),
      bovines: bovines.map(withoutUserId),
      weighings: weighings.map(withoutBovineUserId),
      disposals: disposals.map(withoutBovineUserId),
      reproductiveEvents: reproductiveEvents.map(withoutBovineUserId),
      healthEvents: healthEvents.map(withoutBovineUserId),
      movements: movements.map(withoutBovineUserId),
    },
  };
}
