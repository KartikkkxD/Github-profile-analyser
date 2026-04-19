import { EventEmitter } from "node:events";

// Per-jobId event bus. Lives in process memory.
// Consumers subscribe via SSE; producers (worker) call emit().
class JobBus {
  constructor() {
    this.emitters = new Map();
  }

  _get(jobId) {
    let e = this.emitters.get(jobId);
    if (!e) {
      e = new EventEmitter();
      e.setMaxListeners(50);
      this.emitters.set(jobId, e);
    }
    return e;
  }

  emit(jobId, event) {
    this._get(jobId).emit("event", event);
  }

  subscribe(jobId, handler) {
    const e = this._get(jobId);
    e.on("event", handler);
    return () => e.off("event", handler);
  }

  close(jobId) {
    const e = this.emitters.get(jobId);
    if (!e) return;
    e.emit("close");
    e.removeAllListeners();
    this.emitters.delete(jobId);
  }

  onClose(jobId, handler) {
    const e = this._get(jobId);
    e.once("close", handler);
    return () => e.off("close", handler);
  }
}

export const bus = new JobBus();
