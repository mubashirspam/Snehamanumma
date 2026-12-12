import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

declare global {
  var __familyPool: Pool | undefined;
}

function makePool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) console.warn("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  const local = !connectionString || /localhost|127\.0\.0\.1/.test(connectionString);
  return new Pool({ connectionString, max: 5, ssl: local ? undefined : { rejectUnauthorized: true } });
}

// Reuse one pool across hot reloads in development.
const pool = globalThis.__familyPool ?? makePool();
if (process.env.NODE_ENV !== "production") globalThis.__familyPool = pool;

export const db = drizzle(pool, { schema });
export { schema };
