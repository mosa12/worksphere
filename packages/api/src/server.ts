import { createApp } from "./app";
import { config } from "./config";
import { logger } from "./utils/logger";
import { pool } from "./db";
import { redis } from "./redis";

async function main() {
  const app = createApp();
  const server = app.listen(config.port, () => logger.info({ port: config.port }, "api listening"));

  const shutdown = async (sig: string) => {
    logger.info({ sig }, "shutting down");
    server.close();
    await pool.end().catch(() => {});
    redis.disconnect();
    process.exit(0);
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
main().catch((e) => { logger.error(e); process.exit(1); });