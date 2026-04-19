import { estimateTokens } from "./tokenEstimator.js";

// Packs files into a single context string under budget.
// Returns { text, included: [paths], truncated: bool }.
export function packFiles(files, { maxTokens }) {
  let total = 0;
  const parts = [];
  const included = [];
  let truncated = false;

  for (const f of files) {
    const block = `\n----- FILE: ${f.path} -----\n${f.content}\n`;
    const tokens = estimateTokens(block);
    if (total + tokens > maxTokens) {
      truncated = true;
      continue;
    }
    parts.push(block);
    included.push(f.path);
    total += tokens;
  }

  return { text: parts.join(""), included, truncated, approxTokens: total };
}

// Splits files into multiple chunks each under maxTokens.
export function chunkFiles(files, { maxTokens }) {
  const chunks = [];
  let cur = [];
  let curTokens = 0;

  for (const f of files) {
    const t = estimateTokens(f.content) + estimateTokens(f.path) + 20;
    if (curTokens + t > maxTokens && cur.length > 0) {
      chunks.push(cur);
      cur = [];
      curTokens = 0;
    }
    cur.push(f);
    curTokens += t;
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}
