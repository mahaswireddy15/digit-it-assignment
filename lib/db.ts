import "server-only";
import { Pool, type PoolClient } from "pg";

// Reuse one pool across hot reloads, otherwise development leaks connections.
const globalForDb = globalThis as unknown as { pool?: Pool };

export const db =
  globalForDb.pool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });

if (process.env.NODE_ENV !== "production") globalForDb.pool = db;

/** Runs several queries as one unit: either all of them take effect, or none do. */
export async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
