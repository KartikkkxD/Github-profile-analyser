"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useMemo } from "react";
import MorphBlock from "./MorphBlock";
import type { AnalysisEvent, AnalysisSnapshot, ModuleName } from "@/lib/api";
import { out } from "@/lib/motion";

export const BLOCK_LAYOUT: { id: string; module?: ModuleName; label: string; tone: "paper" | "acid" | "lavender" | "electric" | "ink"; rotation: number; col: number; row: number; w: number; h: number }[] = [
  { id: "morph-0", module: "summary",      label: "SUMMARY",     tone: "paper",    rotation: -1.5, col: 1,  row: 1, w: 5, h: 2 },
  { id: "morph-1", module: "architecture", label: "ARCH",        tone: "lavender", rotation: 1,    col: 6,  row: 1, w: 4, h: 2 },
  { id: "morph-2", module: "techStack",    label: "STACK",       tone: "paper",    rotation: -0.5, col: 10, row: 1, w: 3, h: 2 },
  { id: "morph-3", module: "skillLevel",   label: "SKILL",       tone: "acid",     rotation: 2,    col: 1,  row: 3, w: 3, h: 2 },
  { id: "morph-4", module: "quality",      label: "QUALITY",     tone: "paper",    rotation: -1,   col: 4,  row: 3, w: 3, h: 2 },
  { id: "morph-5", module: "improvements", label: "FIXES",       tone: "paper",    rotation: 1.5,  col: 7,  row: 3, w: 3, h: 2 },
  { id: "morph-6",                          label: "TREE",        tone: "paper",    rotation: -0.5, col: 10, row: 3, w: 3, h: 2 },
  { id: "morph-7",                          label: "CHAT",        tone: "electric", rotation: 0.5,  col: 1,  row: 5, w: 6, h: 2 },
  { id: "morph-8",                          label: "GRAPH",       tone: "paper",    rotation: -1,   col: 7,  row: 5, w: 3, h: 2 },
  { id: "morph-9",                          label: "∎",           tone: "ink",      rotation: 2,    col: 10, row: 5, w: 3, h: 2 },
];

type Props = {
  snap: AnalysisSnapshot | null;
  events: AnalysisEvent[];
};

export default function AnalysisLoader({ snap, events }: Props) {
  const moduleFill = useMemo(() => {
    const m = snap?.modules;
    return {
      summary:      m?.summary?.state      === "done" ? 1 : m?.summary?.state      === "running" ? 0.5 : 0,
      architecture: m?.architecture?.state === "done" ? 1 : m?.architecture?.state === "running" ? 0.5 : 0,
      techStack:    m?.techStack?.state    === "done" ? 1 : m?.techStack?.state    === "running" ? 0.5 : 0,
      skillLevel:   m?.skillLevel?.state   === "done" ? 1 : m?.skillLevel?.state   === "running" ? 0.5 : 0,
      quality:      m?.quality?.state      === "done" ? 1 : m?.quality?.state      === "running" ? 0.5 : 0,
      improvements: m?.improvements?.state === "done" ? 1 : m?.improvements?.state === "running" ? 0.5 : 0,
    } as Record<ModuleName, number>;
  }, [snap?.modules]);

  const progress = snap?.progress ?? 0;
  const baseFill = Math.min(1, progress / 100);

  return (
    <div className="relative w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest opacity-60">ANALYZING</div>
          <h1 className="font-display text-5xl md:text-7xl font-bold leading-none">
            {snap?.owner || "…"}<span className="text-hot">/</span>{snap?.repo || "…"}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="font-mono text-xs uppercase tracking-widest opacity-60">PROGRESS</div>
          <div className="relative h-4 w-64 brut-border bg-paper overflow-hidden">
            <motion.div
              className="h-full bg-acid"
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: out }}
            />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums">{Math.round(progress)}%</div>
        </div>
      </div>

      {/* Block grid */}
      <div className="grid grid-cols-12 auto-rows-[70px] md:auto-rows-[88px] gap-4">
        {BLOCK_LAYOUT.map((b) => {
          const fill = b.module ? moduleFill[b.module] : baseFill;
          const isRunning = b.module && snap?.modules?.[b.module]?.state === "running";
          return (
            <MorphBlock
              key={b.id}
              layoutId={b.id}
              rotation={b.rotation}
              tone={b.tone}
              fill={fill}
              pulse={isRunning || undefined}
              className="flex items-end p-3"
              style={{
                gridColumn: `${b.col} / span ${b.w}`,
                gridRow: `${b.row} / span ${b.h}`,
              }}
            >
              <div className="flex w-full items-end justify-between">
                <div className={`font-display font-bold text-lg md:text-2xl ${b.tone === "ink" ? "text-paper" : "text-ink"}`}>
                  {b.label}
                </div>
                {b.module && (
                  <div className={`font-mono text-[10px] uppercase tracking-widest ${b.tone === "ink" ? "text-paper/60" : "text-ink/60"}`}>
                    {snap?.modules?.[b.module]?.state || "pending"}
                  </div>
                )}
              </div>
            </MorphBlock>
          );
        })}
      </div>

      {/* Log stream */}
      <div className="mt-10 brut-border brut-shadow bg-ink text-paper">
        <div className="flex items-center justify-between px-4 py-2 border-b-[3px] border-paper/20">
          <span className="font-mono text-xs uppercase tracking-widest">LOG</span>
          <span className="font-mono text-xs opacity-60">{events.length} events</span>
        </div>
        <div className="p-4 h-56 overflow-y-auto font-mono text-xs leading-relaxed">
          <AnimatePresence initial={false}>
            {events.slice(-60).map((e, i) => (
              <motion.div
                key={`${e.at || 0}-${i}-${e.step}`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, ease: out }}
                className="flex gap-3"
              >
                <span className="opacity-40 tabular-nums">{String(e.progress || 0).padStart(3, " ")}%</span>
                <span className="text-acid">&gt;</span>
                <span className="opacity-60 uppercase tracking-wider">[{e.step}]</span>
                <span className="opacity-90 flex-1">{e.message}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
