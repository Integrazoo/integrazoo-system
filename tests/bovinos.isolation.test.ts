import { beforeEach, describe, it, expect } from 'vitest';
import { eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';
import { db } from '@/db';
import { bovine } from '@/db/schema';
import { resetDb } from './helpers/test-db';
import { setSession } from './helpers/auth-control';
import { seedUser, seedBovine } from './helpers/seed';
import { GET as listBovines } from '@/app/api/bovinos/route';
import { GET as getBovine, DELETE as deleteBovine } from '@/app/api/bovinos/[earTag]/route';

const ctx = (earTag: string) => ({ params: Promise.resolve({ earTag }) });

beforeEach(async () => {
  await resetDb();
  await seedUser('userA');
  await seedUser('userB');
  // userA owns A-001; userB owns B-001 (same-looking herd, different owner)
  await seedBovine('userA', 'A-001', { name: 'Mimosa' });
  await seedBovine('userB', 'B-001', { name: 'Estrela' });
});

describe('bovine list isolation', () => {
  it('owner sees only their own animals', async () => {
    setSession({ user: { id: 'userA', role: 'USER' } });
    const res = await listBovines(new NextRequest('http://localhost/api/bovinos?page=1&limit=50'));
    const body = JSON.stringify(await res.json());
    expect(res.status).toBe(200);
    expect(body).toContain('A-001');
    expect(body).not.toContain('B-001');
  });

  it("a user's list never leaks another user's animals", async () => {
    setSession({ user: { id: 'userB', role: 'USER' } });
    const res = await listBovines(new NextRequest('http://localhost/api/bovinos?page=1&limit=50'));
    const body = JSON.stringify(await res.json());
    expect(body).toContain('B-001');
    expect(body).not.toContain('A-001');
  });

  it('rejects unauthenticated requests', async () => {
    setSession(null);
    const res = await listBovines(new NextRequest('http://localhost/api/bovinos'));
    expect(res.status).toBe(401);
  });
});

describe('bovine detail isolation', () => {
  it('owner can read their animal', async () => {
    setSession({ user: { id: 'userA', role: 'USER' } });
    const res = await getBovine(new NextRequest('http://localhost/api/bovinos/A-001'), ctx('A-001'));
    expect(res.status).toBe(200);
  });

  it("cannot read another user's animal (404, no leak)", async () => {
    setSession({ user: { id: 'userB', role: 'USER' } });
    const res = await getBovine(new NextRequest('http://localhost/api/bovinos/A-001'), ctx('A-001'));
    expect(res.status).toBe(404);
    expect(JSON.stringify(await res.json())).not.toContain('Mimosa');
  });
});

describe('bovine delete isolation', () => {
  it("cannot delete another user's animal", async () => {
    setSession({ user: { id: 'userB', role: 'USER' } });
    const res = await deleteBovine(new NextRequest('http://localhost/api/bovinos/A-001', { method: 'DELETE' }), ctx('A-001'));
    expect(res.status).not.toBe(200);
    // A-001 must still exist for userA
    const rows = await db.select().from(bovine).where(eq(bovine.earTag, 'A-001'));
    expect(rows).toHaveLength(1);
  });
});
