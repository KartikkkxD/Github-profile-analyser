import { chatStream, buildContext } from "./ai.service.js";
import { store } from "../models/analysisStore.js";
import { env } from "../config/env.js";

const SYSTEM = `You are a senior engineer reviewing this repository with the user.
- Be concise, concrete, and specific.
- When asked about a file, reference its actual path.
- Prefer answering from the provided repo context. If something is not in context, say so briefly.
- Use short paragraphs and lists. No filler.`;

export async function* streamChat(jobId, { messages, fileContext }) {
  const job = store.get(jobId);
  if (!job) throw new Error("Job not found");

  const files = Array.from(job.files?.entries() || []).map(([path, content]) => ({ path, content }));
  const contextStr = buildContext({
    meta: job.meta || { owner: job.owner, repo: job.repo, default_branch: "main" },
    files,
    fileTree: job.fileTree || [],
  });

  // Inline any explicitly referenced files into the last user turn.
  const enriched = messages.map((m, i) => {
    if (i !== messages.length - 1 || m.role !== "user") return m;
    if (!fileContext?.length) return m;
    const extra = fileContext
      .map((p) => {
        const content = job.files?.get(p);
        if (!content) return null;
        return `\n\n--- REFERENCED FILE: ${p} ---\n${content.slice(0, 6000)}`;
      })
      .filter(Boolean)
      .join("\n");
    return { role: "user", content: `${m.content}${extra}` };
  });

  if (env.aiMode === "local") {
    yield* ollamaChatStream(contextStr, enriched);
    return;
  }
  
  if (env.aiMode === "openrouter") {
    yield* openRouterChatStream(contextStr, enriched);
    return;
  }
  
  if (env.aiMode === "anthropic") {
    yield* chatStream({ system: SYSTEM, context: contextStr, messages: enriched });
    return;
  }

  // Fallback to static rule-based streams if no AI/Ollama is configured.
  yield* ruleBasedChatStream(jobId, enriched);
}

async function* ruleBasedChatStream(jobId, messages) {
  const lastUserMsg = messages[messages.length - 1]?.content?.toLowerCase() || "";
  const job = store.get(jobId);
  const data = job?.modules || {};

  let reply = "I am operating in limited mode, so custom AI explanations are disabled. ";

  if (lastUserMsg.includes("tech stack")) {
    const stack = data.techStack?.data?.items?.map((i) => i.name).join(", ") || "Unknown";
    reply = `Based on the repository signatures, the primary tech stack consists of: ${stack}.`;
  } else if (lastUserMsg.includes("architecture")) {
    reply = data.architecture?.data?.text || "The architecture is separated into top-level functional directories according to standard patterns.";
  } else if (lastUserMsg.includes("biggest risks") || lastUserMsg.includes("concerns")) {
    const concerns = data.quality?.data?.concerns?.join(" ") || "No major concerns were deterministically identified.";
    reply = `Key structural concerns: ${concerns}`;
  } else if (lastUserMsg.includes("how would i add")) {
    reply = "To add a new feature, mirror the existing file structure in the `src/` or `app/` directories and ensure you update any relevant tests or documentation.";
  } else {
    const summary = data.summary?.data?.text || "This repository lacks detailed metadata.";
    reply = `Here is a summary instead: ${summary}\n\n*Note: Free-form question answering evaluates against raw AST which is currently disabled.*`;
  }

  // Stream out response slowly
  for (const word of reply.split(" ")) {
    await new Promise((r) => setTimeout(r, 40));
    yield word + " ";
  }
}

async function* ollamaChatStream(contextStr, messages) {
  const payload = {
    model: "llama3",
    messages: [
      { role: "system", content: `${SYSTEM}\n\n<repository_context>\n${contextStr}\n</repository_context>` },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ],
    stream: true,
  };

  try {
    const res = await fetch(`${env.ollamaUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`Ollama error: ${res.statusText}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunks = decoder.decode(value, { stream: true }).split("\n").filter(Boolean);
      for (const raw of chunks) {
        try {
          const json = JSON.parse(raw);
          if (json.message?.content) {
            yield json.message.content;
          }
        } catch {
          // ignore malformed JSON chunk line
        }
      }
    }
  } catch (err) {
      yield `\n\n[Ollama Connection Failed: Ensure it is running at ${env.ollamaUrl} and 'llama3' is pulled. Error: ${err.message}]`;
  }
}

async function* openRouterChatStream(contextStr, messages) {
  if (!env.openRouterKey) {
    yield "[Error: OPENROUTER_API_KEY is not set. Chat disabled.]";
    return;
  }

  const payload = {
    model: env.openRouterModel,
    messages: [
      { role: "system", content: `${SYSTEM}\n\n<repository_context>\n${contextStr}\n</repository_context>` },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ],
    stream: true,
  };

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${env.openRouterKey}`,
        "HTTP-Referer": env.frontendOrigin
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(()=>"");
      throw new Error(`OpenRouter Error: ${res.status} ${errTxt}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split("\n");
      buffer = chunks.pop() || "";
      
      for (const line of chunks) {
        if (!line.trim() || line.includes("[DONE]")) continue;
        if (line.startsWith("data: ")) {
          try {
            const raw = line.slice(6);
            const json = JSON.parse(raw);
            if (json.choices?.[0]?.delta?.content) {
              yield json.choices[0].delta.content;
            }
          } catch {
            // ignore
          }
        }
      }
    }
  } catch (err) {
    yield `\n\n[OpenRouter Connection Failed: ${err.message}]`;
  }
}

export const SUGGESTED_PROMPTS = [
  "Explain the architecture",
  "Where is auth handled?",
  "What are the biggest risks in this codebase?",
  "How would I add a new feature?",
];
