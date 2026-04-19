import Anthropic from "@anthropic-ai/sdk";
import fetch from "node-fetch";
import { env } from "../config/env.js";
import { log } from "../config/logger.js";

const OPUS = "claude-opus-4-7";
const HAIKU = "claude-haiku-4-5-20251001";

let client = null;
function getClient() {
  if (!env.anthropicKey) throw new Error("ANTHROPIC_API_KEY is not set");
  if (!client) client = new Anthropic({ apiKey: env.anthropicKey });
  return client;
}

// Build the stable, cacheable context block. Same for every module → cache hit.
export function buildContext({ meta, files, fileTree }) {
  const header = [
    `REPO: ${meta.owner}/${meta.repo}`,
    meta.description ? `DESCRIPTION: ${meta.description}` : null,
    meta.language ? `PRIMARY LANGUAGE: ${meta.language}` : null,
    meta.topics?.length ? `TOPICS: ${meta.topics.join(", ")}` : null,
    meta.stars != null ? `STARS: ${meta.stars}` : null,
    `DEFAULT BRANCH: ${meta.default_branch}`,
  ].filter(Boolean).join("\n");

  const treeBlock = "FILE TREE (ranked):\n" +
    fileTree.slice(0, 120).map((f) => `- ${f.path}${f.role ? ` [${f.role}]` : ""}`).join("\n");

  const filesBlock = files.map((f) =>
    `\n===== ${f.path} =====\n${truncate(f.content, 8000)}`
  ).join("\n");

  return `${header}\n\n${treeBlock}\n\n${filesBlock}`;
}

function truncate(s, n) {
  if (!s) return "";
  return s.length > n ? s.slice(0, n) + "\n... [truncated]" : s;
}

// --- JSON extraction helper -----------------------------------------------
function extractJson(text) {
  if (!text) return null;
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fence ? fence[1] : text;
  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first === -1 || last === -1) return null;
  try {
    return JSON.parse(raw.slice(first, last + 1));
  } catch {
    return null;
  }
}

async function callOpenRouterModule({ system, userPrompt, context, temperature = 0.3, maxTokens = 1500 }) {
  if (!env.openRouterKey) throw new Error("OPENROUTER_API_KEY is not set");
  
  const payload = {
    model: env.openRouterModel,
    temperature,
    max_tokens: maxTokens,
    messages: [
      { role: "system", content: `${system}\n\n<repository_context>\n${context}\n</repository_context>` },
      { role: "user", content: userPrompt }
    ],
  };

  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.openRouterKey}`,
        "HTTP-Referer": env.frontendOrigin,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    
    if (res.ok) {
      const json = await res.json();
      const text = json.choices?.[0]?.message?.content || "";
      return { text, usage: json.usage || {} };
    }
    
    const txt = await res.text().catch(() => "");
    if (res.status === 429 || res.status >= 500) {
      if (attempt < 4) {
        log.warn(`OpenRouter upstream error ${res.status}. Retrying in ${attempt * 4}s...`);
        await new Promise(r => setTimeout(r, attempt * 4000));
        continue;
      }
    }
    throw new Error(`OpenRouter error: ${res.status} ${txt}`);
  }
}

async function callModule(args) {
  if (env.aiMode === "openrouter") {
    return callOpenRouterModule(args);
  }

  const { system, userPrompt, context, temperature = 0.3, maxTokens = 1500 } = args;
  const c = getClient();
  const res = await c.messages.create({
    model: OPUS,
    max_tokens: maxTokens,
    temperature,
    system: [
      { type: "text", text: system },
      { type: "text", text: `<repository_context>\n${context}\n</repository_context>`, cache_control: { type: "ephemeral" } },
    ],
    messages: [{ role: "user", content: userPrompt }],
  });
  const text = res.content?.[0]?.type === "text" ? res.content[0].text : "";
  return { text, usage: res.usage };
}

async function callJsonModule(args) {
  const { text, usage } = await callModule(args);
  let data = extractJson(text);
  if (!data) {
    // Retry once with a stricter nudge
    const retry = await callModule({
      ...args,
      userPrompt: args.userPrompt + "\n\nReturn ONLY valid JSON. No prose.",
      temperature: 0.1,
    });
    data = extractJson(retry.text);
  }
  return { data, text, usage };
}

// --- Module generators ----------------------------------------------------

export async function generateSummary(ctx) {
  const { text, usage } = await callModule({
    system: "You are a principal engineer. Produce a concise, high-signal summary of what this project does. 3–5 sentences. No marketing speak. Plain text only.",
    userPrompt: "Write the summary.",
    context: ctx,
    maxTokens: 500,
  });
  return { text: text.trim(), usage };
}

export async function generateArchitecture(ctx) {
  const { data, usage } = await callJsonModule({
    system: "You are a principal engineer. Describe this project's architecture and the role of its main layers. Return JSON.",
    userPrompt: `Return JSON of this exact shape:
{
  "text": "2-3 paragraph architecture overview",
  "layers": [
    { "name": "e.g. API layer", "files": ["path/a", "path/b"], "role": "one-line role" }
  ]
}
Include 3-6 layers. Use actual file paths from the context.`,
    context: ctx,
    maxTokens: 1800,
  });
  return { ...(data || { text: "", layers: [] }), usage };
}

export async function generateTechStack(ctx) {
  const { data, usage } = await callJsonModule({
    system: "Identify the tech stack. Categories: language, framework, library, tool, infra, db, test. Return JSON.",
    userPrompt: `Return JSON:
{ "items": [ { "name": "Next.js", "category": "framework", "confidence": 0.95 } ] }
Include 6-18 items. Confidence 0-1 based on evidence in files.`,
    context: ctx,
    maxTokens: 1200,
  });
  return { items: data?.items || [], usage };
}

export async function generateSkillLevel(ctx) {
  const { data, usage } = await callJsonModule({
    system: "Infer the developer's skill level from code quality signals: naming, structure, error handling, testing, typing, abstractions, idioms. Be honest, not flattering.",
    userPrompt: `Return JSON:
{
  "level": "junior" | "mid" | "senior" | "staff",
  "reasoning": "2-3 sentences",
  "signals": [ "short concrete observation", "..." ]
}
Include 4-8 signals. Reference specific patterns or files.`,
    context: ctx,
    maxTokens: 800,
  });
  return {
    level: data?.level || "mid",
    reasoning: data?.reasoning || "",
    signals: data?.signals || [],
    usage,
  };
}

export async function generateQuality(ctx) {
  const { data, usage } = await callJsonModule({
    system: "Rate overall code quality 0-100. Be calibrated: 50 is average, 70 is good, 85+ is excellent. List concrete strengths and concerns.",
    userPrompt: `Return JSON:
{
  "score": 0-100,
  "strengths": [ "short concrete strength" ],
  "concerns": [ "short concrete concern" ]
}
3-6 items each.`,
    context: ctx,
    maxTokens: 900,
  });
  return {
    score: Math.max(0, Math.min(100, Number(data?.score) || 50)),
    strengths: data?.strengths || [],
    concerns: data?.concerns || [],
    usage,
  };
}

export async function generateImprovements(ctx) {
  const { data, usage } = await callJsonModule({
    system: "Suggest concrete, high-leverage improvements. Prefer what would have the biggest impact. No trivia.",
    userPrompt: `Return JSON:
{ "items": [ { "title": "short title", "detail": "1-2 sentences", "priority": "high"|"medium"|"low" } ] }
4-7 items.`,
    context: ctx,
    maxTokens: 1100,
  });
  return { items: data?.items || [], usage };
}

export const MODULE_GENERATORS = {
  summary: generateSummary,
  architecture: generateArchitecture,
  techStack: generateTechStack,
  skillLevel: generateSkillLevel,
  quality: generateQuality,
  improvements: generateImprovements,
};

export const MODULE_NAMES = Object.keys(MODULE_GENERATORS);

// --- Chat (streaming, Haiku) ----------------------------------------------

export async function* chatStream({ system, context, messages }) {
  const c = getClient();
  const stream = await c.messages.stream({
    model: HAIKU,
    max_tokens: 1500,
    system: [
      { type: "text", text: system },
      { type: "text", text: `<repository_context>\n${context}\n</repository_context>`, cache_control: { type: "ephemeral" } },
    ],
    messages,
  });

  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta?.type === "text_delta") {
      yield event.delta.text;
    }
  }
}

export function aiReady() {
  if (env.aiMode === "openrouter") return Boolean(env.openRouterKey);
  return Boolean(env.anthropicKey);
}
