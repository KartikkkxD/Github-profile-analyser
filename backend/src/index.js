import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { log } from "./config/logger.js";
import { initCache } from "./services/cache.service.js";
import { initQueue } from "./jobs/queue.js";
import { registerAnalysisWorker } from "./jobs/analysis.worker.js";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middleware/error.js";

async function main() {
  await initCache();
  await initQueue();
  registerAnalysisWorker();

  const app = express();
  app.use(cors({ origin: env.frontendOrigin, credentials: false }));
  app.use(express.json({ limit: "1mb" }));
  app.use("/api", routes);
  app.use(notFound);
  app.use(errorHandler);

  app.listen(env.port, () => {
    log.ok(`API listening on http://localhost:${env.port}`);
    if (!env.anthropicKey) log.warn("ANTHROPIC_API_KEY is not set — analysis will fail.");
    if (!env.githubToken) log.warn("GITHUB_TOKEN is not set — low rate limit (60/hr).");
  });
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
