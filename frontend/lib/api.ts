export type ModuleName = "summary" | "architecture" | "techStack" | "skillLevel" | "quality" | "improvements";

export type ModuleState = {
  state: "pending" | "running" | "done" | "failed";
  data?: any;
  error?: string;
};

export type AnalysisEvent = {
  step: string;
  progress: number;
  message: string;
  module?: ModuleName;
  data?: any;
  error?: string;
  fileCount?: number;
  chunkCount?: number;
  chunkIndex?: number;
  at?: number;
};

export type FileTreeItem = { path: string; role?: string; size?: number };

export type AnalysisSnapshot = {
  jobId: string;
  owner: string;
  repo: string;
  sha: string | null;
  state: "queued" | "running" | "done" | "error";
  progress: number;
  events: AnalysisEvent[];
  modules: Record<ModuleName, ModuleState>;
  fileTree: FileTreeItem[];
  meta: any;
  createdAt: number;
  suggestedPrompts: string[];
  mode?: "demo" | "hybrid" | "limited" | "local";
};

export type RepoPreview = {
  owner: string;
  repo: string;
  description?: string;
  stars?: number;
  language?: string;
  topics?: string[];
  default_branch?: string;
};

const API = "/api";

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(body || `${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function startAnalysis(url: string) {
  const res = await fetch(`${API}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  return json<{ jobId: string; owner: string; repo: string }>(res);
}

export async function getAnalysis(jobId: string) {
  return json<AnalysisSnapshot>(await fetch(`${API}/analysis/${jobId}`));
}

export async function getRepoPreview(url: string) {
  const res = await fetch(`${API}/preview?url=${encodeURIComponent(url)}`);
  if (!res.ok) return null;
  return (await res.json()) as RepoPreview;
}

export async function getFile(jobId: string, path: string) {
  const res = await fetch(`${API}/analysis/${jobId}/file?path=${encodeURIComponent(path)}`);
  if (!res.ok) return null;
  return res.text();
}

export async function regenerateModule(jobId: string, name: ModuleName) {
  const res = await fetch(`${API}/analysis/${jobId}/modules/${name}/regenerate`, { method: "POST" });
  return json<{ state: string; data: any }>(res);
}

export function streamAnalysis(jobId: string, onEvent: (e: AnalysisEvent) => void): () => void {
  const es = new EventSource(`${API}/analysis/${jobId}/stream`);
  es.onmessage = (ev) => {
    try {
      const parsed = JSON.parse(ev.data) as AnalysisEvent;
      onEvent(parsed);
    } catch {}
  };
  es.onerror = () => {
    es.close();
  };
  return () => es.close();
}

export async function chat(
  jobId: string,
  messages: { role: "user" | "assistant"; content: string }[],
  fileContext: string[],
  onChunk: (t: string) => void,
  signal?: AbortSignal
) {
  const res = await fetch(`${API}/chat/${jobId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, fileContext }),
    signal,
  });
  if (!res.ok || !res.body) {
    const txt = await res.text().catch(() => "");
    throw new Error(txt || `${res.status}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    onChunk(decoder.decode(value, { stream: true }));
  }
}
