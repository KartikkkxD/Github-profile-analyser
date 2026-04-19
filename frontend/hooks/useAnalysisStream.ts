"use client";

import { useEffect, useRef, useState } from "react";
import { getAnalysis, streamAnalysis, type AnalysisEvent, type AnalysisSnapshot } from "@/lib/api";

export function useAnalysisStream(jobId: string | null) {
  const [snap, setSnap] = useState<AnalysisSnapshot | null>(null);
  const [events, setEvents] = useState<AnalysisEvent[]>([]);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;

    (async () => {
      try {
        const s = await getAnalysis(jobId);
        if (!cancelled) {
          setSnap(s);
          setEvents(s.events);
        }
      } catch {}
    })();

    const close = streamAnalysis(jobId, (ev) => {
      if (!mounted.current) return;
      setEvents((prev) => [...prev, ev]);
      setSnap((prev) => {
        if (!prev) return prev;
        const next: AnalysisSnapshot = { ...prev, progress: Math.max(prev.progress, ev.progress || 0) };
        if (ev.step === "module_started" && ev.module) {
          next.modules = { ...prev.modules, [ev.module]: { ...prev.modules[ev.module], state: "running" } };
        }
        if (ev.step === "module_completed" && ev.module) {
          const failed = !!ev.error;
          next.modules = {
            ...prev.modules,
            [ev.module]: failed
              ? { state: "failed", error: ev.error }
              : { state: "done", data: ev.data },
          };
        }
        if (ev.step === "done") next.state = "done";
        if (ev.step === "error") next.state = "error";
        if (ev.fileCount && !prev.fileTree?.length) {
          // snapshot refresh happens lazily below
        }
        return next;
      });
    });

    // Periodically refresh snapshot so fileTree + files populate when available.
    const poll = setInterval(async () => {
      if (!mounted.current) return;
      try {
        const s = await getAnalysis(jobId);
        setSnap((prev) => {
          if (!prev) return s;
          if (s.fileTree?.length !== prev.fileTree?.length || s.meta) return { ...prev, fileTree: s.fileTree, meta: s.meta };
          return prev;
        });
        if (s.state === "done" || s.state === "error") clearInterval(poll);
      } catch {}
    }, 2500);

    return () => {
      cancelled = true;
      close();
      clearInterval(poll);
    };
  }, [jobId]);

  return { snap, events, setSnap };
}
