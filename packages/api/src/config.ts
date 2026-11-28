import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || "postgres://worksphere:worksphere@localhost:5432/worksphere",
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || "dev-access-secret-change-me",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "dev-refresh-secret-change-me",
  analyticsUrl: process.env.ANALYTICS_URL || "http://localhost:8000",
  analyticsToken: process.env.ANALYTICS_TOKEN || "dev-analytics-token",
  webhookSecret: process.env.WEBHOOK_SECRET || "dev-webhook-secret-change-me",
  accessTtlSec: 15 * 60,
  refreshTtlSec: 7 * 24 * 60 * 60,
};