import { streamChat } from "../services/chat.service.js";
import { aiReady } from "../services/ai.service.js";

export async function chat(req, res) {
  const { jobId } = req.params;
  const { messages, fileContext } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages_required" });
  }
  if (!aiReady()) return res.status(500).json({ error: "ai_unconfigured" });

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  try {
    for await (const chunk of streamChat(jobId, { messages, fileContext })) {
      res.write(chunk);
    }
    res.end();
  } catch (err) {
    res.write(`\n\n[error: ${err.message}]`);
    res.end();
  }
}
