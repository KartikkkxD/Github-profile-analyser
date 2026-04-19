import { Router } from "express";
import {
  startAnalyze,
  getAnalysis,
  streamAnalysis,
  getFile,
  regenerate,
  preview,
} from "../controllers/analyze.controller.js";
import { rateLimit } from "../middleware/rateLimit.js";

const r = Router();

r.post("/analyze", rateLimit({ max: 10 }), startAnalyze);
r.get("/preview", preview);
r.get("/analysis/:jobId", getAnalysis);
r.get("/analysis/:jobId/stream", streamAnalysis);
r.get("/analysis/:jobId/file", getFile);
r.post("/analysis/:jobId/modules/:name/regenerate", rateLimit({ max: 20 }), regenerate);

export default r;
