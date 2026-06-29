import { beforeEach, describe, it, expect } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';
import { db } from '@/db';
import { bovine, bovinePaddockMovement } from '@/db/schema';
import { resetDb } from './helpers/test-db';
import { setSession } from './helpers/auth-control';
import { seedUser, seedBovine, seedPaddock } from './helpers/seed';
import { GET as listPaddocks } from '@/app/api/bovinos/piquetes/route';
import { GET as getPaddock } from '@/app/api/bovinos/piquetes/[id]/route';
import { POST as movePaddock } from '@/app/api/bovinos/movimentacoes/route';

const asUser = (id: string) => setSession({ user: { id, role: 'USER' } });
const jsonReq = (url: string, method: string, body: unknown) =>
  new NextRequest(url, { method, body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });

beforeEach(async () => {
  await resetDb();
  await seedUser('userA');
  await seedUser('userB');
  await seedPaddock('userA', 'pad-A', 'Piquete do Norte');
  await seedPaddock('userB', 'pad-B', 'Piquete do Sul');
  await seedBovine('userA', 'A-001', { name: 'Mimosa' });
});

describe('paddock list isolation', () => {
  it('owner sees only their paddocks', async () => {
    asUser('userA');
    const body = JSON.stringify(await (await listPaddocks()).json());
    expect(body).toContain('pad-A');
    expect(body).not.toContain('pad-B');
  });

  it("a user's paddock list never leaks another user's paddocks", async () => {
    asUser('userB');
    const body = JSON.stringify(await (await listPaddocks()).json());
    expect(body).toContain('pad-B');
    expect(body).not.toContain('pad-A');
  });
});

describe('paddock detail isolation', () => {
  it("userB cannot read userA's paddock", async () => {
    asUser('userB');
    const res = await getPaddock(new NextRequest('http://localhost/api/bovinos/piquetes/pad-A'), {
      params: Promise.resolve({ id: 'pad-A' }),
    });
    expect(res.status).toBe(404);
  });
});

describe('move ownership', () => {
  it("userB cannot move userA's animal into userB's paddock", async () => {
    asUser('userB');
    const res = await movePaddock(
      jsonReq('http://localhost/api/bovinos/movimentacoes', 'POST', {
        toPaddockId: 'pad-B',
        earTags: ['A-001'],
      })
    );
    expect(res.status).not.toBe(200);
    expect(res.status).not.toBe(201);

    // A-001 must remain unmoved and unlogged
    const [animal] = await db
      .select()
      .from(bovine)
      .where(and(eq(bovine.earTag, 'A-001'), eq(bovine.userId, 'userA')));
    expect(animal.currentPaddockId).toBeNull();

    const moves = await db
      .select()
      .from(bovinePaddockMovement)
      .where(eq(bovinePaddockMovement.bovineEarTag, 'A-001'));
    expect(moves).toHaveLength(0);
  });
});
