import { Router } from "express";
import analyzeRoutes from "./analyze.routes.js";
import chatRoutes from "./chat.routes.js";
import { cacheMode } from "../services/cache.service.js";
import { queue } from "../jobs/queue.js";

const r = Router();
r.get("/health", (req, res) => {
  res.json({
    ok: true,
    cache: cacheMode(),
    queue: queue().mode,
    uptime: Math.round(process.uptime()),
  });
});
r.use(analyzeRoutes);
r.use(chatRoutes);

export default r;
