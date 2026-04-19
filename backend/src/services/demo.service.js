import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function getDemoFilePath(owner, repo) {
  const filename = `${owner}-${repo}.json`.toLowerCase();
  return path.join(__dirname, "../demo-data", filename);
}

export function isDemoRepo(owner, repo) {
  return fs.existsSync(getDemoFilePath(owner, repo));
}

export function getDemoAnalysis(owner, repo) {
  const p = getDemoFilePath(owner, repo);
  if (!fs.existsSync(p)) return null;
  const raw = fs.readFileSync(p, "utf-8");
  return JSON.parse(raw);
}
