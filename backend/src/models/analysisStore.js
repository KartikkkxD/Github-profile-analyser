// In-memory store with a Prisma-ready interface.
// When migrating:
//   create        -> Analysis.create
//   update        -> Analysis.update
//   setModule     -> AnalysisModule.upsert
//   appendEvent   -> AnalysisEvent.create (with capped retention)
//   get/getFile   -> Analysis.findUnique + relations

import { MODULE_NAMES } from "../services/ai.service.js";

const MAX_EVENTS = 200;
const jobs = new Map(); // jobId -> record

function freshModules() {
  return Object.fromEntries(MODULE_NAMES.map((n) => [n, { state: "pending" }]));
}

function createRecord(jobId, owner, repo) {
  const rec = {
    jobId,
    owner,
    repo,
    sha: null,
    state: "queued",
    progress: 0,
    events: [],
    modules: freshModules(),
    fileTree: [],
    files: new Map(),
    meta: null,
    createdAt: Date.now(),
  };
  jobs.set(jobId, rec);
  return rec;
}

export const store = {
  create(jobId, { owner, repo }) {
    return createRecord(jobId, owner, repo);
  },

  get(jobId) {
    return jobs.get(jobId) || null;
  },

  update(jobId, patch) {
    const rec = jobs.get(jobId);
    if (!rec) return null;
    Object.assign(rec, patch);
    return rec;
  },

  setModule(jobId, name, patch) {
    const rec = jobs.get(jobId);
    if (!rec) return;
    rec.modules[name] = { ...rec.modules[name], ...patch };
  },

  appendEvent(jobId, event) {
    const rec = jobs.get(jobId);
    if (!rec) return;
    rec.events.push({ ...event, at: Date.now() });
    if (rec.events.length > MAX_EVENTS) {
      rec.events.splice(0, rec.events.length - MAX_EVENTS);
    }
  },

  getFile(jobId, path) {
    const rec = jobs.get(jobId);
    return rec?.files?.get(path) || null;
  },

  // Serializable snapshot for API responses (Map -> array paths).
  snapshot(jobId) {
    const rec = jobs.get(jobId);
    if (!rec) return null;
    return {
      jobId: rec.jobId,
      owner: rec.owner,
      repo: rec.repo,
      sha: rec.sha,
      state: rec.state,
      progress: rec.progress,
      events: rec.events,
      modules: rec.modules,
      fileTree: rec.fileTree,
      meta: rec.meta,
      createdAt: rec.createdAt,
    };
  },
};
