// One small query function for two databases:
//  - DATABASE_URL set: Postgres (for example Supabase)
//  - otherwise: PGlite, a Postgres that runs inside Node (no account needed)
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export type Query = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;

const store = globalThis as unknown as { leadDb?: Promise<Query> };

async function connect(): Promise<Query> {
  if (process.env.DATABASE_URL) {
    const { default: postgres } = await import('postgres');
    // prepare: false is needed for Supabase's transaction pooler.
    const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 }); // one connection suits serverless hosting
    return async <T>(text: string, params: unknown[] = []) =>
      (await sql.unsafe(text, params as never[])) as unknown as T[];
  }

  if (process.env.VERCEL) throw new Error('DATABASE_URL is required when deployed.');

  const { PGlite } = await import('@electric-sql/pglite');
  const { vector } = await import('@electric-sql/pglite-pgvector');
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), '.data', 'db');
  if (!dir.startsWith('memory://')) await mkdir(path.dirname(dir), { recursive: true });
  const db = await PGlite.create(dir, { extensions: { vector } });
  await db.exec(await readFile(path.join(process.cwd(), 'supabase', 'schema.sql'), 'utf8'));
  return async <T>(text: string, params: unknown[] = []) =>
    (await db.query(text, params)).rows as T[];
}

export const query: Query = async (sql, params) => {
  store.leadDb ??= connect().catch((error) => {
    store.leadDb = undefined; // allow a retry on the next request
    throw error;
  });
  return (await store.leadDb)(sql, params);
};
