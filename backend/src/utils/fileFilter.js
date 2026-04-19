const SKIP_DIRS = [
  "node_modules/", "dist/", "build/", ".next/", ".git/", ".turbo/",
  "vendor/", "target/", "__pycache__/", ".venv/", "venv/", "coverage/",
  ".cache/", "out/", ".parcel-cache/", ".svelte-kit/",
];

const SKIP_FILES = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
  "Cargo.lock", "Gemfile.lock", "poetry.lock", "composer.lock",
  ".DS_Store",
]);

const SKIP_EXT = new Set([
  // binaries / media / fonts
  "png", "jpg", "jpeg", "gif", "webp", "svg", "ico", "bmp", "tiff",
  "mp3", "mp4", "mov", "avi", "webm", "wav", "ogg", "flac",
  "zip", "tar", "gz", "rar", "7z", "bz2",
  "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx",
  "woff", "woff2", "ttf", "otf", "eot",
  "exe", "dll", "so", "dylib", "bin", "class", "jar",
  "psd", "ai", "sketch", "fig",
]);

const MANIFEST_FILES = new Set([
  "package.json", "tsconfig.json", "pyproject.toml", "Cargo.toml",
  "go.mod", "Dockerfile", "docker-compose.yml", "docker-compose.yaml",
  "requirements.txt", "setup.py", "Gemfile", "pom.xml", "build.gradle",
  "next.config.js", "next.config.mjs", "vite.config.js", "vite.config.ts",
  "tailwind.config.js", "tailwind.config.ts", ".env.example",
]);

const ENTRY_BASENAMES = new Set([
  "index", "main", "app", "server", "run",
]);

function extOf(path) {
  const m = path.match(/\.([^./]+)$/);
  return m ? m[1].toLowerCase() : "";
}

function basename(path) {
  return path.split("/").pop() || path;
}

function baseNoExt(name) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? name : name.slice(0, dot);
}

export function shouldSkip(path, size) {
  const p = path.toLowerCase();
  if (SKIP_DIRS.some((d) => p.includes(d))) return true;
  const name = basename(path);
  if (SKIP_FILES.has(name)) return true;
  if (SKIP_EXT.has(extOf(name))) return true;
  if (typeof size === "number" && size > 200_000) return true;
  if (name.startsWith(".") && name !== ".env.example") return true;
  return false;
}

function priorityRank(path) {
  const name = basename(path);
  const depth = path.split("/").length;
  if (/^README/i.test(name)) return 0;
  if (MANIFEST_FILES.has(name)) return 1;
  if (ENTRY_BASENAMES.has(baseNoExt(name).toLowerCase())) return 2;
  if (path.toLowerCase().startsWith("src/") && depth <= 3) return 3;
  return 4 + depth * 0.1;
}

export function inferRole(path) {
  const name = basename(path);
  if (/^README/i.test(name)) return "docs";
  if (MANIFEST_FILES.has(name)) return "config";
  if (ENTRY_BASENAMES.has(baseNoExt(name).toLowerCase())) return "entry";
  if (/test|spec/i.test(path)) return "test";
  if (path.startsWith("src/")) return "source";
  if (/^(lib|packages|apps)\//.test(path)) return "source";
  return undefined;
}

export function filterAndRank(items, { maxFiles, maxBytes }) {
  const kept = items
    .filter((it) => it.type === "blob" && !shouldSkip(it.path, it.size))
    .map((it) => ({ ...it, priority: priorityRank(it.path), role: inferRole(it.path) }))
    .sort((a, b) => a.priority - b.priority);

  const selected = [];
  let total = 0;
  for (const it of kept) {
    if (selected.length >= maxFiles) break;
    const s = it.size || 0;
    if (total + s > maxBytes) continue;
    selected.push(it);
    total += s;
  }
  return { selected, totalBytes: total, allRanked: kept };
}
