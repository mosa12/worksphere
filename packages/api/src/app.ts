import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import pinoHttp from "pino-http";
import { requestId } from "./middleware/requestId";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { authRouter } from "./routes/auth.routes";
import { orgRouter } from "./routes/org.routes";
import { projectRouter } from "./routes/project.routes";
import { taskRouter } from "./routes/task.routes";
import { webhookRouter } from "./routes/webhook.routes";
import { healthRouter } from "./routes/health.routes";
import { swaggerDoc } from "./docs/swagger";
import { logger } from "./utils/logger";

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(requestId);
  app.use(pinoHttp({ logger, genReqId: (req) => (req as any).requestId }));
  app.use(rateLimit({ windowMs: 60_000, max: 300 }));

  app.use(healthRouter);
  // Raw JSON spec (for Postman import, codegen, etc.)
app.get("/api-docs/swagger.json", (_req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.json(swaggerDoc);
});

// Interactive UI at /api-docs
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDoc));

  const v1 = express.Router();
  v1.use(authRouter);
  v1.use(orgRouter);
  v1.use(projectRouter);
  v1.use(taskRouter);
  v1.use(webhookRouter);
  app.use("/api/v1", v1);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}