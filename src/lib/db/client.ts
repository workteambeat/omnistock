import "../env";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool, PoolConfig } from "pg";
import { drizzle as drizzleNode, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migrateNode } from "drizzle-orm/node-postgres/migrator";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { pglite?: PGlite; pool?: Pool; db?: Database };

const driver = process.env.DB_DRIVER === "postgres" ? "postgres" : "pglite";

const POSTGRES_POOL_CONFIG: PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  max: parseInt(process.env.DB_POOL_MAX ?? "10", 10),
  min: parseInt(process.env.DB_POOL_MIN ?? "2", 10),
  idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT ?? "30000", 10),
  connectionTimeoutMillis: parseInt(process.env.DB_CONNECT_TIMEOUT ?? "5000", 10),
  maxUses: 7500,
  allowExitOnIdle: true,
};

function createDb(): Database {
  if (driver === "postgres") {
    const pool = globalForDb.pool ?? new Pool(POSTGRES_POOL_CONFIG);
    if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

    pool.on("error", (err) => {
      console.error("[DB] Unexpected pool error:", err);
    });

    return drizzleNode(pool, { schema });
  }

  const isTest = process.env.VITEST === "true" || process.env.NODE_ENV === "test" || process.env.VITEST_WORKER_ID !== undefined;
  const dataDir = isTest ? ":memory:" : (process.env.PGLITE_DATA_DIR ?? path.join(process.cwd(), ".run/pgdata"));
  if (!isTest) fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const client = globalForDb.pglite ?? new PGlite(dataDir);
  if (process.env.NODE_ENV !== "production") globalForDb.pglite = client;
  return drizzlePglite(client, { schema }) as unknown as Database;
}

function resolveDb(): Database {
  globalForDb.db ??= createDb();
  return globalForDb.db;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, property) {
    const instance = resolveDb();
    const value = Reflect.get(instance, property);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export const dbDriver = driver;

export async function migrate(): Promise<void> {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (driver === "postgres") {
    await migrateNode(db as Parameters<typeof migrateNode>[0], { migrationsFolder });
  } else {
    await migratePglite(db as unknown as Parameters<typeof migratePglite>[0], { migrationsFolder });
  }
}

export async function closePool(): Promise<void> {
  if (globalForDb.pool) {
    await globalForDb.pool.end();
    globalForDb.pool = undefined;
  }
  if (globalForDb.pglite) {
    await globalForDb.pglite.close();
    globalForDb.pglite = undefined;
  }
  globalForDb.db = undefined;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  baseDelay = 100,
): Promise<T> {
  let lastError: Error;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (i === retries) break;
      const delay = baseDelay * Math.pow(2, i) + Math.random() * 50;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError!;
}