import { pool } from "../src/db";
import { redis } from "../src/redis";

afterAll(async () => {
  await pool.end().catch(() => {});
  redis.disconnect();
});