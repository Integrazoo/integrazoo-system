import { beforeEach, describe, it, expect } from 'vitest';
import { gzipSync } from 'node:zlib';
import { eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';
import { db } from '@/db';
import { bovine, weighing } from '@/db/schema';
import { resetDb } from './helpers/test-db';
import { setSession, clearSession } from './helpers/auth-control';
import { seedUser, seedBovine, seedWeighing, seedPaddock } from './helpers/seed';
import { GET, POST } from '@/app/api/conta/backup/route';

const asUser = (id: string) => setSession({ user: { id, role: 'USER' } });
const post = (modo: string, body: BodyInit) =>
  POST(new NextRequest(`http://localhost/api/conta/backup?modo=${modo}`, { method: 'POST', body }));

async function exportText(userId: string): Promise<string> {
  asUser(userId);
  const res = await GET();
  expect(res.status).toBe(200);
  return res.text();
}

const tagsOf = async (userId: string) =>
  (await db.select().from(bovine).where(eq(bovine.userId, userId))).map((b) => b.earTag).sort();

beforeEach(async () => {
  await resetDb();
  clearSession();
  await seedUser('userA');
  await seedUser('userB');
  await seedPaddock('userA', 'pad-A1', 'Piquete do Norte');
  await seedBovine('userA', 'A-001', { currentPaddockId: 'pad-A1' });
  await seedWeighing('userA', 'A-001', 180);
  await seedBovine('userB', 'B-001');
});

describe('auth', () => {
  it('GET and POST require a session', async () => {
    expect((await GET()).status).toBe(401);
    expect((await post('mesclar', '{}')).status).toBe(401);
  });
});

describe('GET /api/conta/backup', () => {
  it('downloads the backup as an attachment', async () => {
    asUser('userA');
    const res = await GET();
    expect(res.headers.get('content-disposition')).toMatch(
      /attachment; filename="integrazoo_backup_\d{4}-\d{2}-\d{2}\.json"/,
    );
    const body = await res.json();
    expect(body.format).toBe('integrazoo-backup');
    expect(body.data.bovines.map((b: { earTag: string }) => b.earTag)).toEqual(['A-001']);
  });
});

describe('POST /api/conta/backup', () => {
  it('imports a plain JSON body', async () => {
    const text = await exportText('userA');
    asUser('userB');
    const res = await post('mesclar', text);
    expect(res.status).toBe(200);
    const { summary } = await res.json();
    expect(summary.bovines).toEqual({ created: 1, skipped: 0 });
    expect(await tagsOf('userB')).toEqual(['A-001', 'B-001']);
  });

  it('imports a gzip-compressed body', async () => {
    const text = await exportText('userA');
    asUser('userB');
    const res = await post('substituir', new Uint8Array(gzipSync(text)));
    expect(res.status).toBe(200);
    expect(await tagsOf('userB')).toEqual(['A-001']);
  });

  it('rejects an unknown mode', async () => {
    const text = await exportText('userA');
    asUser('userB');
    expect((await post('apagar', text)).status).toBe(400);
  });

  it('rejects a file that is not an Integrazoo backup', async () => {
    asUser('userB');
    const notJson = await post('mesclar', 'brinco,nome\nA-1,Mimosa');
    expect(notJson.status).toBe(400);
    const otherJson = await post('mesclar', JSON.stringify({ hello: 'world' }));
    expect(otherJson.status).toBe(400);
    expect((await otherJson.json()).error).toContain('não é um backup');
  });

  it('rejects a corrupt gzip body with 400', async () => {
    asUser('userB');
    const corrupt = new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 0xde, 0xad, 0xbe, 0xef]);
    expect((await post('mesclar', corrupt)).status).toBe(400);
  });

  it('rejects invalid data and writes nothing', async () => {
    const backup = JSON.parse(await exportText('userA'));
    backup.data.bovines[0].sex = 'unicórnio';
    asUser('userB');
    const res = await post('substituir', JSON.stringify(backup));
    expect(res.status).toBe(400);
    expect((await res.json()).details[0]).toContain('data.bovines.0.sex');
    expect(await tagsOf('userB')).toEqual(['B-001']);
  });

  it('rejects dangling references and writes nothing', async () => {
    const backup = JSON.parse(await exportText('userA'));
    backup.data.weighings[0].bovineEarTag = 'X-999';
    asUser('userB');
    const res = await post('substituir', JSON.stringify(backup));
    expect(res.status).toBe(400);
    expect(await tagsOf('userB')).toEqual(['B-001']);
  });

  it('substituir with an empty backup empties the account', async () => {
    await seedUser('userC');
    const emptyBackup = await exportText('userC');
    asUser('userA');
    const res = await post('substituir', emptyBackup);
    expect(res.status).toBe(200);
    expect(await tagsOf('userA')).toEqual([]);
    expect(await db.select().from(weighing).where(eq(weighing.bovineUserId, 'userA'))).toHaveLength(0);
    expect(await tagsOf('userB')).toEqual(['B-001']);
  });
});
