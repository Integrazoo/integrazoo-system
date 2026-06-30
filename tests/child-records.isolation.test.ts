import { beforeEach, describe, it, expect } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';
import { db } from '@/db';
import { bovine, weighing } from '@/db/schema';
import { resetDb } from './helpers/test-db';
import { setSession } from './helpers/auth-control';
import {
  seedUser,
  seedBovine,
  seedWeighing,
  seedDisposal,
  seedReproductiveEvent,
  seedHealthEvent,
} from './helpers/seed';
import { GET as listWeighings, POST as createWeighing } from '@/app/api/bovinos/pesagens/route';
import { GET as listHealth } from '@/app/api/bovinos/saude/route';
import { GET as listRepro } from '@/app/api/bovinos/reproductive-event/route';
import { GET as listSaidas } from '@/app/api/bovinos/saidas/route';
import { PATCH as patchBovine } from '@/app/api/bovinos/[earTag]/route';

const asUser = (id: string) => setSession({ user: { id, role: 'USER' } });
const jsonReq = (url: string, method: string, body: unknown) =>
  new NextRequest(url, { method, body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });

beforeEach(async () => {
  await resetDb();
  await seedUser('userA');
  await seedUser('userB');
  await seedBovine('userA', 'A-001', { name: 'Mimosa', sex: 'fêmea' });
  await seedWeighing('userA', 'A-001', 333);
  await seedDisposal('userA', 'A-001');
  await seedReproductiveEvent('userA', 'A-001');
  await seedHealthEvent('userA', 'A-001');
});

describe('child-record list isolation (userB must never see userA rows)', () => {
  const cases: Array<[string, (r: NextRequest) => Promise<Response>]> = [
    ['weighings (pesagens)', listWeighings as never],
    ['health events (saude)', listHealth as never],
    ['reproductive events', listRepro as never],
    ['disposals (saidas)', listSaidas as never],
  ];

  for (const [name, handler] of cases) {
    it(`${name}: owner sees A-001, other user does not`, async () => {
      asUser('userA');
      const ownerBody = JSON.stringify(await (await handler(new NextRequest('http://localhost/api/x'))).json());
      expect(ownerBody).toContain('A-001');

      asUser('userB');
      const otherBody = JSON.stringify(await (await handler(new NextRequest('http://localhost/api/x'))).json());
      expect(otherBody).not.toContain('A-001');
    });
  }
});

describe('weighing create ownership', () => {
  it('userB cannot log a weighing against userA\'s animal', async () => {
    asUser('userB');
    const res = await createWeighing(
      jsonReq('http://localhost/api/bovinos/pesagens', 'POST', {
        bovineEarTag: 'A-001',
        weightKG: 200,
        date: new Date().toISOString(),
      })
    );
    expect(res.status).not.toBe(201);
    expect(res.status).not.toBe(200);
    // No weighing row may have been attached to A-001 under userB
    const leaked = await db
      .select()
      .from(weighing)
      .where(and(eq(weighing.bovineEarTag, 'A-001'), eq(weighing.bovineUserId, 'userB')));
    expect(leaked).toHaveLength(0);
  });
});

describe('bovine update ownership', () => {
  it("userB cannot rename userA's animal", async () => {
    asUser('userB');
    const res = await patchBovine(
      jsonReq('http://localhost/api/bovinos/A-001', 'PATCH', { name: 'HACKED' }),
      { params: Promise.resolve({ earTag: 'A-001' }) }
    );
    expect(res.status).not.toBe(200);
    const [row] = await db
      .select()
      .from(bovine)
      .where(and(eq(bovine.earTag, 'A-001'), eq(bovine.userId, 'userA')));
    expect(row.name).toBe('Mimosa');
  });
});
