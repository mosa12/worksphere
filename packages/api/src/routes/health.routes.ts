import { Router } from "express";
import { pool } from "../db";
import { redis } from "../redis";

export const healthRouter = Router();

healthRouter.get("/health/live", (_req, res) => res.json({ status: "ok" }));

healthRouter.get("/health/ready", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    await redis.ping();
    res.json({ status: "ready" });
  } catch (e: any) {
    res.status(503).json({ status: "not_ready", reason: e.message });
  }
});