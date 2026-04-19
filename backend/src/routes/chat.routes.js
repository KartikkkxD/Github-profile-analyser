import { Router } from "express";
import { chat } from "../controllers/chat.controller.js";
import { rateLimit } from "../middleware/rateLimit.js";

const r = Router();
r.post("/chat/:jobId", rateLimit({ max: 60 }), chat);
export default r;
