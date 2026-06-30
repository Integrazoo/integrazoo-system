import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import * as schema from '@/db/schema';

// Real in-memory Postgres loaded with the project's actual schema (exported via
// `npx drizzle-kit export` into tests/fixtures/schema.sql — regenerate that file
// when the schema changes).
const client = new PGlite();
const schemaSql = readFileSync(
  path.join(process.cwd(), 'tests', 'fixtures', 'schema.sql'),
  'utf8'
);
await client.exec(schemaSql);

const drizzleDb = drizzle({ client, schema });

// The app's neon-http driver exposes db.batch([...]); the pglite driver does not.
// Several routes (saidas, sessao, movimentacoes) call db.batch(). For these
// isolation tests we only care that each query runs (not real atomicity), so we
// shim batch as sequential execution.
(drizzleDb as unknown as { batch: (q: unknown[]) => Promise<unknown[]> }).batch =
  async (queries: unknown[]) => {
    const out: unknown[] = [];
    for (const q of queries) out.push(await (q as Promise<unknown>));
    return out;
  };

export const db = drizzleDb;
export const pg = client;

const ALL_TABLES = [
  'bovine_paddock_movement',
  'paddock',
  'sanitary_protocol',
  'batch_commit',
  'health_event',
  'reproductive_event',
  'disposal',
  'weighing',
  'bovine',
  '"session"',
  'account',
  'verification',
  '"user"',
];

export async function resetDb() {
  await client.exec(
    `TRUNCATE ${ALL_TABLES.join(', ')} RESTART IDENTITY CASCADE;`
  );
}
