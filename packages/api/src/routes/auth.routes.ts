import { Router } from "express";
import { z } from "zod";
import { validateBody } from "../middleware/validate";
import * as svc from "../services/auth.service";
import { authenticate } from "../middleware/auth";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  fullName: z.string().min(1).max(120),
});
authRouter.post("/auth/register", validateBody(registerSchema), async (req, res, next) => {
  try { res.status(201).json(await svc.register(req.body.email, req.body.password, req.body.fullName)); }
  catch (e) { next(e); }
});

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
authRouter.post("/auth/login", validateBody(loginSchema), async (req, res, next) => {
  try { res.json(await svc.login(req.body.email, req.body.password)); }
  catch (e) { next(e); }
});

authRouter.post("/auth/refresh", async (req, res, next) => {
  try { res.json(await svc.refresh(req.body?.refreshToken || "")); } catch (e) { next(e); }
});

authRouter.post("/auth/logout", async (req, res, next) => {
  try { await svc.logout(req.body?.refreshToken || ""); res.status(204).end(); } catch (e) { next(e); }
});

authRouter.get("/auth/me", authenticate, async (req, res) => {
  res.json({ user: req.auth });
});