import { beforeEach, describe, it, expect } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import {
  bovine,
  bovinePaddockMovement,
  disposal,
  healthEvent,
  paddock,
  reproductiveEvent,
  sanitaryProtocol,
  weighing,
} from '@/db/schema';
import { resetDb } from './helpers/test-db';
import {
  seedUser,
  seedBovine,
  seedWeighing,
  seedDisposal,
  seedReproductiveEvent,
  seedHealthEvent,
  seedPaddock,
} from './helpers/seed';
import {
  accountBackupSchema,
  validateBackupReferences,
  type AccountBackup,
} from '@/lib/account-backup/format';
import { buildAccountBackup } from '@/lib/account-backup/export';
import { importAccountBackup } from '@/lib/account-backup/import';

/** Serialize + parse, exactly as the file travels through download/upload. */
const roundTrip = (b: AccountBackup): AccountBackup =>
  accountBackupSchema.parse(JSON.parse(JSON.stringify(b)));

async function seedUserA() {
  await seedPaddock('userA', 'pad-A1', 'Piquete do Norte');
  await seedPaddock('userA', 'pad-A2', 'Piquete do Sul');
  await seedBovine('userA', 'A-001', {
    name: 'Mimosa',
    sex: 'fêmea',
    currentPaddockId: 'pad-A1',
    dateOfBirth: '2024-03-10',
    acquisitionCost: '1500.50',
  });
  await seedBovine('userA', 'A-002', { currentPaddockId: 'pad-A2' });
  await seedWeighing('userA', 'A-001', 180);
  await seedWeighing('userA', 'A-002', 210);
  await seedDisposal('userA', 'A-002');
  await seedReproductiveEvent('userA', 'A-001');
  await seedHealthEvent('userA', 'A-001');
  await db.insert(bovinePaddockMovement).values({
    bovineEarTag: 'A-001',
    bovineUserId: 'userA',
    fromPaddockId: 'pad-A2',
    toPaddockId: 'pad-A1',
  });
  await db.insert(sanitaryProtocol).values({
    userId: 'userA',
    name: 'Aftosa',
    eventType: 'vacinação',
    scheduleType: 'calendario',
    scheduleMonths: [5, 11],
  });
}

async function countFor(userId: string) {
  const [b, w, d, r, h, m, p, s] = await Promise.all([
    db.select().from(bovine).where(eq(bovine.userId, userId)),
    db.select().from(weighing).where(eq(weighing.bovineUserId, userId)),
    db.select().from(disposal).where(eq(disposal.bovineUserId, userId)),
    db.select().from(reproductiveEvent).where(eq(reproductiveEvent.bovineUserId, userId)),
    db.select().from(healthEvent).where(eq(healthEvent.bovineUserId, userId)),
    db.select().from(bovinePaddockMovement).where(eq(bovinePaddockMovement.bovineUserId, userId)),
    db.select().from(paddock).where(eq(paddock.userId, userId)),
    db.select().from(sanitaryProtocol).where(eq(sanitaryProtocol.userId, userId)),
  ]);
  return {
    bovines: b.length,
    weighings: w.length,
    disposals: d.length,
    reproductiveEvents: r.length,
    healthEvents: h.length,
    movements: m.length,
    paddocks: p.length,
    sanitaryProtocols: s.length,
  };
}

beforeEach(async () => {
  await resetDb();
  await seedUser('userA');
  await seedUser('userB');
  await seedUserA();
  await seedPaddock('userB', 'pad-B1', 'Piquete do Norte');
  await seedBovine('userB', 'B-001');
});

describe('buildAccountBackup', () => {
  it("exports only the user's own records, without owner columns", async () => {
    const backup = await buildAccountBackup('userA');
    const json = JSON.stringify(backup);

    expect(backup.data.bovines.map((b) => b.earTag)).toEqual(['A-001', 'A-002']);
    expect(backup.data.paddocks).toHaveLength(2);
    expect(backup.data.weighings).toHaveLength(2);
    expect(backup.data.movements).toHaveLength(1);
    expect(backup.data.sanitaryProtocols).toHaveLength(1);
    expect(json).not.toContain('userA');
    expect(json).not.toContain('B-001');
    expect(json).not.toContain('pad-B1');
  });

  it('produces a file the schema accepts and that has consistent references', async () => {
    const parsed = roundTrip(await buildAccountBackup('userA'));
    expect(validateBackupReferences(parsed.data)).toEqual([]);
  });
});

describe('validateBackupReferences', () => {
  it('flags duplicates and dangling references', async () => {
    const b = roundTrip(await buildAccountBackup('userA'));
    b.data.bovines.push({ ...b.data.bovines[0] });
    b.data.paddocks.push({ ...b.data.paddocks[0], id: 'other-id' });
    b.data.weighings.push({ ...b.data.weighings[0], bovineEarTag: 'X-999' });
    b.data.movements.push({ ...b.data.movements[0], toPaddockId: 'ghost' });

    const errors = validateBackupReferences(b.data).join('\n');
    expect(errors).toContain('brinco "A-001" repetido');
    expect(errors).toContain('nome de piquete "Piquete do Norte" repetido');
    expect(errors).toContain('brinco "X-999" não existe');
    expect(errors).toContain('piquete "ghost" não existe');
  });
});

describe('importAccountBackup', () => {
  it('round-trips A → empty account with every record and paddock link', async () => {
    await seedUser('userC');
    const backup = roundTrip(await buildAccountBackup('userA'));

    const summary = await importAccountBackup('userC', backup, 'mesclar');

    expect(await countFor('userC')).toEqual(await countFor('userA'));
    expect(summary.bovines).toEqual({ created: 2, skipped: 0 });

    const newPaddocks = await db.select().from(paddock).where(eq(paddock.userId, 'userC'));
    const idByName = new Map(newPaddocks.map((p) => [p.name, p.id]));
    expect(idByName.get('Piquete do Norte')).not.toBe('pad-A1');

    const [mimosa] = await db.select().from(bovine).where(and(eq(bovine.userId, 'userC'), eq(bovine.earTag, 'A-001')));
    expect(mimosa.currentPaddockId).toBe(idByName.get('Piquete do Norte'));
    expect(mimosa.dateOfBirth).toBe('2024-03-10');
    expect(mimosa.acquisitionCost).toBe('1500.50');

    const [move] = await db
      .select()
      .from(bovinePaddockMovement)
      .where(eq(bovinePaddockMovement.bovineUserId, 'userC'));
    expect(move.fromPaddockId).toBe(idByName.get('Piquete do Sul'));
    expect(move.toPaddockId).toBe(idByName.get('Piquete do Norte'));

    // Source account untouched
    expect((await countFor('userA')).bovines).toBe(2);
  });

  it('mesclar skips existing ear tags with their history and reuses paddocks by name', async () => {
    // userB already has a paddock named "Piquete do Norte" and animal A-001
    await seedBovine('userB', 'A-001', { name: 'Outra' });
    await seedWeighing('userB', 'A-001', 99);
    const backup = roundTrip(await buildAccountBackup('userA'));

    const summary = await importAccountBackup('userB', backup, 'mesclar');

    expect(summary.bovines).toEqual({ created: 1, skipped: 1 });
    expect(summary.paddocks).toEqual({ created: 1, skipped: 1 });
    expect(summary.reproductiveEvents).toEqual({ created: 0, skipped: 1 });
    expect(summary.healthEvents).toEqual({ created: 0, skipped: 1 });
    expect(summary.movements).toEqual({ created: 0, skipped: 1 });
    expect(summary.weighings).toEqual({ created: 1, skipped: 1 });

    const [existing] = await db.select().from(bovine).where(and(eq(bovine.userId, 'userB'), eq(bovine.earTag, 'A-001')));
    expect(existing.name).toBe('Outra');

    const [a002] = await db.select().from(bovine).where(and(eq(bovine.userId, 'userB'), eq(bovine.earTag, 'A-002')));
    const sul = (await db.select().from(paddock).where(eq(paddock.userId, 'userB'))).find(
      (p) => p.name === 'Piquete do Sul',
    );
    expect(a002.currentPaddockId).toBe(sul?.id);

    const counts = await countFor('userB');
    expect(counts.bovines).toBe(3); // B-001, A-001 (own), A-002
    expect(counts.paddocks).toBe(2);
    expect(counts.weighings).toBe(2); // own 99 kg + A-002's
  });

  it('mesclar skips protocols whose name already exists', async () => {
    await db.insert(sanitaryProtocol).values({
      userId: 'userB',
      name: 'Aftosa',
      eventType: 'vacinação',
      scheduleType: 'intervalo',
      intervalDays: 180,
    });
    const backup = roundTrip(await buildAccountBackup('userA'));
    const summary = await importAccountBackup('userB', backup, 'mesclar');
    expect(summary.sanitaryProtocols).toEqual({ created: 0, skipped: 1 });
  });

  it("substituir wipes the account's data and leaves other accounts alone", async () => {
    const backup = roundTrip(await buildAccountBackup('userA'));
    const before = await countFor('userA');

    await importAccountBackup('userB', backup, 'substituir');

    const tags = (await db.select().from(bovine).where(eq(bovine.userId, 'userB'))).map((b) => b.earTag);
    expect(tags.sort()).toEqual(['A-001', 'A-002']);
    expect(await countFor('userB')).toEqual(before);
    expect(await countFor('userA')).toEqual(before);
  });

  it('substituir restores a backup over the same account', async () => {
    const backup = roundTrip(await buildAccountBackup('userA'));
    const before = await countFor('userA');
    await seedBovine('userA', 'A-NEW');
    await seedWeighing('userA', 'A-NEW', 50);

    await importAccountBackup('userA', backup, 'substituir');

    expect(await countFor('userA')).toEqual(before);
  });
});
