"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { ModuleName, ModuleState } from "@/lib/api";
import { regenerateModule } from "@/lib/api";
import { out } from "@/lib/motion";

type Props = {
  layoutId: string;
  name: ModuleName;
  label: string;
  module: ModuleState | undefined;
  rotation: number;
  accent: "acid" | "electric" | "lavender" | "hot" | null;
  jobId: string;
  onRegenerated: (name: ModuleName, data: any) => void;
  children: (data: any) => React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
};

export default function ModuleCard({
  layoutId,
  name,
  label,
  module,
  rotation,
  accent,
  jobId,
  onRegenerated,
  children,
  className = "",
  style,
}: Props) {
  const [regenLoading, setRegenLoading] = useState(false);
  const state = module?.state || "pending";
  const data = module?.data;

  const onRegen = async () => {
    if (regenLoading) return;
    setRegenLoading(true);
    try {
      const r = await regenerateModule(jobId, name);
      onRegenerated(name, r.data);
    } catch {}
    setRegenLoading(false);
  };

  return (
    <motion.div
      layoutId={layoutId}
      transition={{ duration: 0.52, ease: [0.85, 0, 0.15, 1] }}
      style={{ rotate: rotation, ...style }}
      className={[
        "relative brut-border brut-shadow bg-paper text-ink overflow-hidden",
        className,
      ].join(" ")}
    >
      {accent && <div className={`absolute left-0 top-0 h-full w-2 bg-${accent}`} />}
      <div className="flex items-center justify-between px-5 pt-4">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 bg-ink" />
          <div className="font-mono text-[11px] uppercase tracking-widest">{label}</div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`font-mono text-[10px] uppercase tracking-widest ${
            state === "done" ? "text-ink/60" : state === "running" ? "text-electric" : state === "failed" ? "text-hot" : "text-ink/40"
          }`}>
            {state}
          </div>
          <motion.button
            onClick={onRegen}
            disabled={regenLoading || state === "running"}
            whileHover={{ rotate: -90 }}
            whileTap={{ scale: 0.9 }}
            data-cursor="hover"
            data-cursor-label="retry"
            className="brut-border h-6 w-6 flex items-center justify-center bg-paper text-ink cursor-none disabled:opacity-40"
            title="Regenerate"
          >
            <span className="font-mono text-xs">↻</span>
          </motion.button>
        </div>
      </div>

      <div className="px-5 pb-5 pt-3">
        <AnimatePresence mode="wait">
          {state === "running" || regenLoading ? (
            <motion.div
              key="skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-2"
            >
              <div className="h-4 w-3/4 shimmer brut-border" />
              <div className="h-4 w-full shimmer brut-border" />
              <div className="h-4 w-5/6 shimmer brut-border" />
              <div className="h-4 w-2/3 shimmer brut-border" />
            </motion.div>
          ) : state === "failed" ? (
            <motion.div
              key="failed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="font-mono text-sm text-hot"
            >
              [error] {module?.error || "failed to generate"}
            </motion.div>
          ) : state === "done" && data ? (
            <motion.div
              key="data"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: out }}
            >
              {children(data)}
            </motion.div>
          ) : (
            <motion.div
              key="pending"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              className="font-mono text-xs uppercase tracking-widest text-ink/50"
            >
              waiting…
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// Typewriter for text modules
export function Typewriter({ text, speed = 1.2 }: { text: string; speed?: number }) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    let raf = 0;
    let i = 0;
    let last = 0;
    const step = (t: number) => {
      if (!last) last = t;
      const dt = t - last;
      const add = Math.max(1, Math.round(dt * speed / 8));
      i = Math.min(text.length, i + add);
      setShown(text.slice(0, i));
      last = t;
      if (i < text.length) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [text, speed]);
  return <>{shown}</>;
}
