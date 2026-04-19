import "dotenv/config";

const num = (v, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};

export const env = {
  port: num(process.env.PORT, 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  githubToken: process.env.GITHUB_TOKEN || "",
  anthropicKey: process.env.ANTHROPIC_API_KEY || "",
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  maxFiles: num(process.env.MAX_FILES, 40),
  maxBytes: num(process.env.MAX_BYTES, 400_000),
  maxChunkTokens: num(process.env.MAX_CHUNK_TOKENS, 60_000),
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:3000",
  aiMode: process.env.AI_MODE || "hybrid", // "demo", "hybrid", "local", "openrouter"
  ollamaUrl: process.env.OLLAMA_URL || "http://localhost:11434",
  openRouterKey: process.env.OPENROUTER_API_KEY || "",
  openRouterModel: "openrouter/free",
};
