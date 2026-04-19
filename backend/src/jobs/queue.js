import { Queue, Worker, QueueEvents } from "bullmq";
import Redis from "ioredis";
import { nanoid } from "nanoid";
import { env } from "../config/env.js";
import { log } from "../config/logger.js";

const QUEUE_NAME = "analysis";
let impl = null; // { enqueue, process, getJob, mode }

export async function initQueue() {
  if (impl) return impl;
  try {
    const conn = new Redis(env.redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      connectTimeout: 800,
      lazyConnect: true,
    });
    await conn.connect();
    await conn.ping();
    impl = makeBullImpl(conn);
    log.ok(`Queue: BullMQ @ ${env.redisUrl}`);
  } catch (err) {
    impl = makeMemoryImpl();
    log.warn(`Queue: redis unavailable (${err.code || err.message}) — using in-memory fallback`);
  }
  return impl;
}

export function queue() {
  if (!impl) throw new Error("Queue not initialized");
  return impl;
}

// ---------- BullMQ impl ----------
function makeBullImpl(conn) {
  const q = new Queue(QUEUE_NAME, { connection: conn });
  const events = new QueueEvents(QUEUE_NAME, { connection: conn.duplicate() });
  events.on("failed", ({ jobId, failedReason }) => log.error(`job ${jobId} failed`, failedReason));
  let worker = null;

  return {
    mode: "bullmq",
    async enqueue(data) {
      const id = nanoid(12);
      await q.add("analyze", data, { jobId: id, removeOnComplete: 100, removeOnFail: 100 });
      return id;
    },
    process(handler) {
      if (worker) return;
      worker = new Worker(
        QUEUE_NAME,
        async (job) => handler(job.id, job.data),
        { connection: conn.duplicate(), concurrency: 2 }
      );
      worker.on("failed", (job, err) => log.error(`worker failed ${job?.id}`, err?.message));
    },
    async getState(jobId) {
      const j = await q.getJob(jobId);
      if (!j) return null;
      return await j.getState();
    },
  };
}

// ---------- In-memory impl ----------
function makeMemoryImpl() {
  const jobs = new Map(); // id -> { data, state }
  let handler = null;

  return {
    mode: "memory",
    async enqueue(data) {
      const id = nanoid(12);
      jobs.set(id, { data, state: "queued" });
      // Run async on next tick so caller gets jobId first.
      setImmediate(async () => {
        if (!handler) return;
        const rec = jobs.get(id);
        rec.state = "active";
        try {
          await handler(id, data);
          rec.state = "completed";
        } catch (err) {
          rec.state = "failed";
          log.error(`memory-queue job ${id} failed`, err.message);
        }
      });
      return id;
    },
    process(h) {
      handler = h;
    },
    async getState(jobId) {
      return jobs.get(jobId)?.state || null;
    },
  };
}
