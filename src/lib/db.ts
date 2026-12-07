import { Pool, type PoolClient, type QueryResultRow } from 'pg';

// One pool per server process (survives hot-reload in dev).
const g = globalThis as unknown as { __pgPool?: Pool };

export const pool: Pool =
  g.__pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined,
    max: 10
  });
if (process.env.NODE_ENV !== 'production') g.__pgPool = pool;

/** Always use parameterised queries ($1, $2 ...) - never string-concatenate user input. */
export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  return pool.query<T>(text, params);
}

/** Runs fn inside a transaction; commits on success, rolls back on any thrown error. */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function audit(
  client: Pick<PoolClient, 'query'> | Pool,
  action: string,
  performedBy: string,
  details: string
) {
  await client.query('INSERT INTO audit_logs (action, performed_by, details) VALUES ($1,$2,$3)', [
    action,
    performedBy.slice(0, 120),
    details
  ]);
}
