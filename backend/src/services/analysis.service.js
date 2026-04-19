import { env } from "../config/env.js";
import { log } from "../config/logger.js";
import { collectRepo } from "./github.service.js";
import { buildContext, MODULE_GENERATORS, MODULE_NAMES } from "./ai.service.js";
import { packFiles } from "../utils/chunker.js";
import { store } from "../models/analysisStore.js";
import { bus } from "../jobs/events.js";
import { isDemoRepo, getDemoAnalysis } from "./demo.service.js";
import { generateStaticAnalysis } from "../utils/staticAnalyzer.js";

// Weights so progress feels smooth across the pipeline.
const PROGRESS_STAGES = {
  fetching_repo: [0, 25],
  filtering_files: [25, 30],
  chunking: [30, 35],
  modules: [35, 95],
  merging_results: [95, 99],
  done: [100, 100],
};

function emit(jobId, event) {
  store.appendEvent(jobId, event);
  store.update(jobId, { progress: event.progress });
  bus.emit(jobId, event);
}

export async function runAnalysis(jobId, { owner, repo }) {
  const started = Date.now();
  try {
    store.update(jobId, { state: "running", progress: 0 });

    // ---------- Fetch + filter ----------
    const { meta, sha, files, fileTree, truncated } = await collectRepo(
      owner,
      repo,
      { maxFiles: env.maxFiles, maxBytes: env.maxBytes },
      (evt) => {
        const [lo, hi] = PROGRESS_STAGES[evt.step] || [0, 100];
        emit(jobId, { ...evt, progress: Math.round(lo + (hi - lo) * 0.5) });
      }
    );

    store.update(jobId, { owner, repo, sha, fileTree, files: new Map(files.map((f) => [f.path, f.content])), meta });

    emit(jobId, {
      step: "chunking",
      progress: 32,
      message: `Packing ${files.length} files into context`,
      chunkCount: 1,
    });

    // ---------- Pack ----------
    const ctx = buildContext({ meta, files, fileTree });
    const packed = packFiles(files, { maxTokens: env.maxChunkTokens });
    log.info(`ctx approx tokens: ${packed.approxTokens}, included: ${packed.included.length}`);

    emit(jobId, {
      step: "chunking",
      progress: 35,
      message: `Context ready (~${Math.round(packed.approxTokens / 1000)}k tokens)`,
    });

    // ---------- Per-module generation (parallel or mocked) ----------
    const modules = MODULE_NAMES;
    const [mLo, mHi] = PROGRESS_STAGES.modules;
    const step = (mHi - mLo) / modules.length;
    let completed = 0;

    let payload = null;
    const isDemo = isDemoRepo(owner, repo);
    const useRealAi = (env.aiMode === "openrouter" || env.aiMode === "anthropic" || (!isDemo && env.aiMode === "local") || !env.aiMode) && !isDemo;
    
    store.update(jobId, { mode: isDemo ? "demo" : (useRealAi ? env.aiMode : "limited") });

    // In demo or hybrid mode, we short-circuit heavy generation completely
    if (!useRealAi) {
      if (isDemo) payload = getDemoAnalysis(owner, repo);
      else payload = generateStaticAnalysis(meta, files, fileTree);
    }

    // Mimic the streaming progression for the UI 
    const mockDelay = () => new Promise(r => setTimeout(r, 800));

    const runOne = async (name) => {
      emit(jobId, {
        step: "module_started",
        module: name,
        progress: Math.round(mLo + completed * step),
        message: `Generating ${name}`,
      });
      store.setModule(jobId, name, { state: "running" });

      try {
        let data;
        if (!useRealAi) {
          await mockDelay();
          data = payload[name] || {};
        } else {
          data = await MODULE_GENERATORS[name](ctx);
        }
        
        store.setModule(jobId, name, { state: "done", data });
        completed += 1;
        emit(jobId, {
          step: "module_completed",
          module: name,
          progress: Math.round(mLo + completed * step),
          message: `✓ ${name}`,
          data,
        });
      } catch (err) {
        log.error(`module ${name} failed`, err.message);
        store.setModule(jobId, name, { state: "failed", error: err.message });
        completed += 1;
        emit(jobId, {
          step: "module_completed",
          module: name,
          progress: Math.round(mLo + completed * step),
          message: `✗ ${name} failed: ${err.message}`,
          error: err.message,
        });
      }
    };

    if (env.aiMode === "openrouter") {
      // Serialize to prevent OpenRouter free-tier rate limits (429 Too Many Requests)
      for (const name of modules) {
        await runOne(name);
      }
    } else {
      await Promise.allSettled(modules.map(runOne));
    }

    emit(jobId, { step: "merging_results", progress: 97, message: "Merging results" });

    store.update(jobId, { state: "done", progress: 100 });
    emit(jobId, {
      step: "done",
      progress: 100,
      message: `Done in ${((Date.now() - started) / 1000).toFixed(1)}s`,
    });
  } catch (err) {
    log.error(`analysis ${jobId} failed`, err);
    store.update(jobId, { state: "error" });
    emit(jobId, {
      step: "error",
      progress: 100,
      message: `Failed: ${err.message}`,
      error: err.message,
    });
  } finally {
    // Close any SSE subscribers after a short grace window.
    setTimeout(() => bus.close(jobId), 1500);
  }
}

export async function regenerateModule(jobId, name) {
  const job = store.get(jobId);
  if (!job) throw new Error("Job not found");
  if (!MODULE_NAMES.includes(name)) throw new Error(`Unknown module: ${name}`);
  const files = Array.from(job.files?.entries() || []).map(([path, content]) => ({ path, content }));
  const ctx = buildContext({ meta: job.meta, files, fileTree: job.fileTree || [] });

  store.setModule(jobId, name, { state: "running" });
  try {
    let data;
    const isDemo = isDemoRepo(job.owner, job.repo);
    const useRealAi = (env.aiMode === "openrouter" || env.aiMode === "anthropic" || (!isDemo && env.aiMode === "local") || !env.aiMode) && !isDemo;

    if (!useRealAi) {
      if (isDemo) {
        const payload = getDemoAnalysis(job.owner, job.repo);
        data = payload[name] || {};
      } else {
        const payload = generateStaticAnalysis(job.meta, files, job.fileTree || []);
        data = payload[name] || {};
      }
      await new Promise((r) => setTimeout(r, 600));
    } else {
      data = await MODULE_GENERATORS[name](ctx);
    }
    
    store.setModule(jobId, name, { state: "done", data });
    return { state: "done", data };
  } catch (err) {
    store.setModule(jobId, name, { state: "failed", error: err.message });
    throw err;
  }
}
