import { Pool } from "pg";
import fs from "fs";
import path from "path";
import { config } from "./config";
import { logger } from "./utils/logger";

export const pool = new Pool({ connectionString: config.databaseUrl, max: 20 });

export async function withTransaction<T>(fn: (c: any) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function runMigrations() {
  const dir = path.join(__dirname, "..", "migrations");
  const files = fs.readdirSync(dir).sort();
  for (const f of files) {
    const sql = fs.readFileSync(path.join(dir, f), "utf8");
    try {
      await pool.query(sql);
      logger.info({ file: f }, "migration applied");
    } catch (e: any) {
      if (e.code === "42P07" || e.code === "42710") {
        logger.info({ file: f }, "migration already applied");
      } else {
        logger.error({ file: f, err: e.message }, "migration failed");
        throw e;
      }
    }
  }
}