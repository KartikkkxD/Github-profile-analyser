import { parseGithubUrl } from "../utils/githubUrl.js";
import { getRepoMeta } from "../services/github.service.js";
import { queue } from "../jobs/queue.js";
import { store } from "../models/analysisStore.js";
import { bus } from "../jobs/events.js";
import { SUGGESTED_PROMPTS } from "../services/chat.service.js";
import { regenerateModule } from "../services/analysis.service.js";
import { aiReady } from "../services/ai.service.js";
import { env } from "../config/env.js";

export async function startAnalyze(req, res) {
  const { url } = req.body || {};
  const parsed = parseGithubUrl(url);
  if (!parsed) return res.status(400).json({ error: "invalid_url", message: "Provide a valid GitHub repo URL." });
  
  if (env.aiMode === "openrouter" && !env.openRouterKey) {
    return res.status(500).json({ error: "ai_unconfigured", message: "OPENROUTER_API_KEY is not set on the server." });
  }
  if (!env.aiMode || env.aiMode === "anthropic") {
    if (!env.anthropicKey) return res.status(500).json({ error: "ai_unconfigured", message: "ANTHROPIC_API_KEY is not set on the server." });
  }

  const jobId = await queue().enqueue(parsed);
  store.create(jobId, parsed);

  res.status(202).json({ jobId, owner: parsed.owner, repo: parsed.repo });
}

export async function getAnalysis(req, res) {
  const snap = store.snapshot(req.params.jobId);
  if (!snap) return res.status(404).json({ error: "not_found" });
  res.json({ ...snap, suggestedPrompts: SUGGESTED_PROMPTS });
}

export async function streamAnalysis(req, res) {
  const { jobId } = req.params;
  const rec = store.get(jobId);
  if (!rec) return res.status(404).json({ error: "not_found" });

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const write = (event) => res.write(`data: ${JSON.stringify(event)}\n\n`);

  // Replay past events first so late subscribers catch up.
  for (const e of rec.events) write(e);
  if (rec.state === "done" || rec.state === "error") {
    write({ step: "done", progress: 100, message: "stream_end" });
    return res.end();
  }

  const unsub = bus.subscribe(jobId, (evt) => write(evt));
  const unsubClose = bus.onClose(jobId, () => {
    write({ step: "done", progress: 100, message: "stream_end" });
    res.end();
  });

  const hb = setInterval(() => res.write(": ping\n\n"), 15_000);

  req.on("close", () => {
    clearInterval(hb);
    unsub();
    unsubClose();
  });
}

export async function getFile(req, res) {
  const { jobId } = req.params;
  const path = String(req.query.path || "");
  if (!path) return res.status(400).json({ error: "path_required" });
  const content = store.getFile(jobId, path);
  if (content == null) return res.status(404).json({ error: "file_not_cached", message: "File isn't in the analysis scope." });
  res.type("text/plain").send(content);
}

export async function regenerate(req, res) {
  const { jobId, name } = req.params;
  try {
    const result = await regenerateModule(jobId, name);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: "regenerate_failed", message: err.message });
  }
}

export async function preview(req, res) {
  const url = String(req.query.url || "");
  const parsed = parseGithubUrl(url);
  if (!parsed) return res.status(400).json({ error: "invalid_url" });
  try {
    const meta = await getRepoMeta(parsed.owner, parsed.repo);
    res.json(meta);
  } catch (err) {
    res.status(404).json({ error: "not_found", message: err.message });
  }
}
