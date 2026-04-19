const RE = /^https?:\/\/github\.com\/([^/\s]+)\/([^/\s?#]+?)(?:\.git)?(?:[/?#].*)?$/i;

export function parseGithubUrl(url) {
  if (typeof url !== "string") return null;
  const m = url.trim().match(RE);
  if (!m) return null;
  return { owner: m[1], repo: m[2] };
}
