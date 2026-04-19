import { env } from "../config/env.js";
import { log } from "../config/logger.js";
import { cacheGet, cacheSet } from "./cache.service.js";
import { filterAndRank } from "../utils/fileFilter.js";

const GH = "https://api.github.com";

function headers() {
  const h = {
    Accept: "application/vnd.github+json",
    "User-Agent": "codebase-analyzer",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (env.githubToken) h.Authorization = `Bearer ${env.githubToken}`;
  return h;
}

async function ghFetch(path) {
  const res = await fetch(`${GH}${path}`, { headers: headers() });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GitHub ${res.status} on ${path}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

export async function getRepoMeta(owner, repo) {
  const key = `gh:meta:${owner}/${repo}`;
  const cached = await cacheGet(key);
  if (cached) return cached;
  const data = await ghFetch(`/repos/${owner}/${repo}`);
  const meta = {
    owner: data.owner?.login || owner,
    repo: data.name || repo,
    description: data.description,
    stars: data.stargazers_count,
    forks: data.forks_count,
    language: data.language,
    topics: data.topics || [],
    default_branch: data.default_branch || "main",
    license: data.license?.spdx_id,
    size: data.size,
    updated_at: data.updated_at,
  };
  await cacheSet(key, meta, 600);
  return meta;
}

export async function getRepoTree(owner, repo, branch) {
  const key = `gh:tree:${owner}/${repo}@${branch}`;
  const cached = await cacheGet(key);
  if (cached) return cached;

  const branchData = await ghFetch(`/repos/${owner}/${repo}/branches/${branch}`);
  const sha = branchData.commit?.sha;
  if (!sha) throw new Error(`No commit sha on branch ${branch}`);

  const tree = await ghFetch(`/repos/${owner}/${repo}/git/trees/${sha}?recursive=1`);
  const out = { sha, tree: tree.tree || [], truncated: !!tree.truncated };
  await cacheSet(key, out, 600);
  return out;
}

export async function getFileContent(owner, repo, sha, path) {
  const key = `gh:blob:${owner}/${repo}@${sha}:${path}`;
  const cached = await cacheGet(key);
  if (cached !== null) return cached;

  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${sha}/${encodeURI(path)}`;
  const res = await fetch(url, { headers: env.githubToken ? { Authorization: `Bearer ${env.githubToken}` } : {} });
  if (!res.ok) {
    log.warn(`raw fetch ${res.status} ${path}`);
    return "";
  }
  const text = await res.text();
  await cacheSet(key, text, 600);
  return text;
}

export async function collectRepo(owner, repo, { maxFiles, maxBytes }, onProgress) {
  onProgress?.({ step: "fetching_repo", message: `Fetching ${owner}/${repo}` });
  const meta = await getRepoMeta(owner, repo);

  onProgress?.({ step: "fetching_repo", message: `Reading tree @ ${meta.default_branch}` });
  const { sha, tree, truncated } = await getRepoTree(owner, repo, meta.default_branch);

  onProgress?.({ step: "filtering_files", message: `Filtering ${tree.length} entries`, fileCount: tree.length });
  const { selected, totalBytes, allRanked } = filterAndRank(tree, { maxFiles, maxBytes });

  onProgress?.({
    step: "filtering_files",
    message: `Keeping ${selected.length} files (${Math.round(totalBytes / 1024)}KB)`,
    fileCount: selected.length,
  });

  const files = [];
  let i = 0;
  for (const it of selected) {
    i += 1;
    onProgress?.({
      step: "fetching_repo",
      message: `(${i}/${selected.length}) ${it.path}`,
    });
    const content = await getFileContent(owner, repo, sha, it.path);
    if (!content) continue;
    files.push({ path: it.path, content, role: it.role, size: it.size });
  }

  const fileTree = allRanked.slice(0, 200).map((it) => ({
    path: it.path,
    role: it.role,
    size: it.size,
  }));

  return { meta, sha, files, fileTree, truncated };
}
