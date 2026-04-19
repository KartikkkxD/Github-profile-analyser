"use client";

import { useEffect, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { useParams } from "next/navigation";
import AnalysisLoader from "@/components/AnalysisLoader";
import SummaryPanel from "@/components/SummaryPanel";
import ModuleCard, { Typewriter } from "@/components/ModuleCard";
import FileTree from "@/components/FileTree";
import ChatWithRepo from "@/components/ChatWithRepo";
import { QualityGauge, TechStackBars, StrengthsSplit } from "@/components/InsightGraphs";
import { useAnalysisStream } from "@/hooks/useAnalysisStream";
import { AnalysisProvider } from "@/lib/analysisContext";

export default function AnalyzePage() {
  const params = useParams();
  const jobId = Array.isArray(params.jobId) ? params.jobId[0] : params.jobId;
  const { snap, events, setSnap } = useAnalysisStream(jobId);

  // Progressive reveal step
  const [revealStep, setRevealStep] = useState(0);

  useEffect(() => {
    if (snap?.state === "done") {
      // Trigger cascade of reveals after morph (morph is ~520ms)
      const timer = setTimeout(() => {
        setRevealStep(1); // Arch + Tech
        setTimeout(() => setRevealStep(2), 200); // Skill + Quality + Fixes
        setTimeout(() => setRevealStep(3), 400); // Tree
        setTimeout(() => setRevealStep(4), 600); // Chat
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [snap?.state]);

  const onRegen = (name: string, data: any) => {
    setSnap((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        modules: {
          ...prev.modules,
          [name]: { state: "done", data },
        },
      };
    });
  };

  const isDone = snap?.state === "done";

  return (
    <AnalysisProvider>
      <div className="min-h-screen bg-paper selection:bg-hot selection:text-paper p-6 md:p-12 overflow-x-hidden">
        <LayoutGroup>
          {!isDone ? (
            <AnalysisLoader snap={snap} events={events} />
          ) : (
            <div className="max-w-[1600px] mx-auto w-full">
              <div className="mb-10 animate-in fade-in duration-500 delay-500 fill-mode-both">
                <div className="font-mono text-xs uppercase tracking-widest opacity-60">ANALYSIS COMPLETE</div>
                <h1 className="font-display text-4xl md:text-5xl font-bold leading-none mt-2">
                  {snap?.owner || "…"}<span className="text-hot">/</span>{snap?.repo || "…"}
                </h1>
                {snap?.mode === "limited" && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }} 
                    animate={{ opacity: 1, y: 0 }} 
                    className="bg-hot text-paper px-4 py-2 mt-4 font-mono text-xs uppercase font-bold inline-block brut-border shadow-[4px_4px_0_0_#0a0a0a]"
                  >
                    Running in Fallback Mode: Showing fast deterministic telemetry. Advanced AI insights unavailable.
                  </motion.div>
                )}
              </div>

              {/* 
                Grid Layout:
                ┌────────────────────────┬────────────────┐
                │ SUMMARY (-1.5°)        │ QUALITY GAUGE  │
                ├────────────────────┬───┴────────────────┤
                │ ARCHITECTURE (1°)  │ TECH STACK (-0.5°) │
                ├────────────────────┴────────────────────┤
                │ SKILL LEVEL (2°)   │ IMPROVEMENTS (-1°) │
                ├────────────────────┬────────────────────┤
                │ FILE TREE          │ CHAT WITH REPO     │
                └────────────────────┴────────────────────┘
              */}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 relative pb-20">
                {/* Row 1 */}
                <div className="col-span-1 md:col-span-8 z-10 min-h-[280px]">
                  <SummaryPanel 
                    layoutId="morph-0" 
                    module={snap?.modules?.summary} 
                    jobId={jobId as string} 
                    onRegenerated={onRegen}
                  />
                </div>
                <div className="col-span-1 md:col-span-4 z-10">
                  <ModuleCard
                    layoutId="morph-4"
                    name="quality"
                    label="Quality"
                    module={snap?.modules?.quality}
                    rotation={0.5}
                    accent={null}
                    jobId={jobId as string}
                    onRegenerated={onRegen}
                    className="h-full"
                    style={{ opacity: revealStep >= 2 ? 1 : 0, transition: "opacity 0.4s" }}
                  >
                    {(data) => <QualityGauge score={data.score} />}
                  </ModuleCard>
                </div>

                {/* Row 2 */}
                <div className="col-span-1 md:col-span-7 z-10 min-h-[320px]">
                  <ModuleCard
                    layoutId="morph-1"
                    name="architecture"
                    label="Architecture"
                    module={snap?.modules?.architecture}
                    rotation={1}
                    accent="lavender"
                    jobId={jobId as string}
                    onRegenerated={onRegen}
                    className="h-full"
                    style={{ 
                      opacity: revealStep >= 1 ? 1 : 0, 
                      y: revealStep >= 1 ? 0 : -40,
                      transition: "opacity 0.5s, transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)"
                    }}
                  >
                    {(data) => (
                      <div className="space-y-4">
                        <p className="font-sans text-sm leading-relaxed"><Typewriter text={data.text || ""} speed={2} /></p>
                        <div className="grid grid-cols-2 gap-4 mt-6">
                          {data.layers?.map((l: any, i: number) => (
                            <motion.div 
                              key={i} 
                              initial={{ opacity: 0 }} 
                              animate={{ opacity: 1 }} 
                              transition={{ delay: 0.5 + i * 0.1 }}
                              className="border-t-2 border-ink pt-2"
                            >
                              <div className="font-mono text-xs font-bold uppercase mb-1">{l.name}</div>
                              <div className="font-sans text-xs text-ink/70 leading-tight">{l.role}</div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                  </ModuleCard>
                </div>
                <div className="col-span-1 md:col-span-5 z-10">
                  <ModuleCard
                    layoutId="morph-2"
                    name="techStack"
                    label="Tech Stack"
                    module={snap?.modules?.techStack}
                    rotation={-0.5}
                    accent="electric"
                    jobId={jobId as string}
                    onRegenerated={onRegen}
                    className="h-full"
                    style={{ opacity: revealStep >= 1 ? 1 : 0, transition: "opacity 0.4s" }}
                  >
                    {(data) => <TechStackBars items={data.items} />}
                  </ModuleCard>
                </div>

                {/* Row 3 */}
                <div className="col-span-1 md:col-span-5 z-10 min-h-[250px]">
                  <ModuleCard
                    layoutId="morph-3"
                    name="skillLevel"
                    label="Skill Level"
                    module={snap?.modules?.skillLevel}
                    rotation={2}
                    accent="hot"
                    jobId={jobId as string}
                    onRegenerated={onRegen}
                    className="h-full"
                    style={{ opacity: revealStep >= 2 ? 1 : 0, transition: "opacity 0.4s" }}
                  >
                    {(data) => (
                      <div>
                        <div className="flex items-end gap-3 mb-3">
                          <span className="font-display text-4xl font-black uppercase text-hot leading-none">
                            {data.level}
                          </span>
                        </div>
                        <p className="font-sans text-sm leading-relaxed mb-4">{data.reasoning}</p>
                        <ul className="space-y-1">
                          {data.signals?.slice(0, 4).map((s: string, i: number) => (
                            <li key={i} className="font-mono text-xs text-ink/80 truncate">
                              • {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </ModuleCard>
                </div>
                <div className="col-span-1 md:col-span-7 z-10">
                  <ModuleCard
                    layoutId="morph-5"
                    name="improvements"
                    label="Improvements"
                    module={snap?.modules?.improvements}
                    rotation={-1}
                    accent="acid"
                    jobId={jobId as string}
                    onRegenerated={onRegen}
                    className="h-full"
                    style={{ opacity: revealStep >= 2 ? 1 : 0, transition: "opacity 0.4s" }}
                  >
                    {(data) => (
                      <div className="space-y-4">
                        {data.items?.map((item: any, i: number) => (
                          <div key={i} className="flex gap-4 items-start">
                            <span className={`font-mono text-[10px] uppercase tracking-widest px-1 shrink-0 mt-1 ${item.priority === 'high' ? 'bg-hot text-paper' : 'bg-ink text-paper'}`}>
                              {item.priority}
                            </span>
                            <div>
                              <div className="font-sans font-bold text-sm">{item.title}</div>
                              <div className="font-sans text-xs text-ink/70 mt-1">{item.detail}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ModuleCard>
                </div>

                {/* Row 4 (Tree & Chat) */}
                <div className="col-span-1 md:col-span-4 z-10 h-[600px] overflow-hidden">
                  <motion.div 
                    layoutId="morph-6"
                    className="h-full"
                    style={{ opacity: revealStep >= 3 ? 1 : 0, transition: "opacity 0.4s" }}
                  >
                    <FileTree tree={snap?.fileTree || []} jobId={jobId as string} rotation={-0.5} />
                  </motion.div>
                </div>
                <div className="col-span-1 md:col-span-8 z-10 h-[600px] overflow-hidden">
                  <motion.div 
                    layoutId="morph-7"
                    className="h-full"
                    style={{ 
                      opacity: revealStep >= 4 ? 1 : 0, 
                      x: revealStep >= 4 ? 0 : 40,
                      transition: "opacity 0.5s, transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)"
                    }}
                  >
                    <ChatWithRepo 
                      jobId={jobId as string} 
                      suggestedPrompts={snap?.suggestedPrompts || [
                        "Explain the architecture",
                        "Where is auth handled?",
                        "What are the biggest risks in this codebase?",
                        "How would I add a new feature?"
                      ]} 
                      rotation={0.5} 
                      mode={snap?.mode}
                    />
                  </motion.div>
                </div>

                {/* Leftover hidden sink blocks for unused loaders */}
                <motion.div layoutId="morph-8" className="hidden" />
                <motion.div layoutId="morph-9" className="hidden" />
              </div>
            </div>
          )}
        </LayoutGroup>
      </div>
    </AnalysisProvider>
  );
}
