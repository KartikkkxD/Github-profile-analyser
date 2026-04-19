"use client";

import { motion } from "framer-motion";

export function QualityGauge({ score }: { score: number }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const fill = (score / 100) * circumference;

  return (
    <div className="flex items-center gap-6 mt-4">
      <div className="relative w-24 h-24">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            className="stroke-ink/10"
            strokeWidth="8"
            fill="none"
          />
          <motion.circle
            cx="50"
            cy="50"
            r={radius}
            className="stroke-acid"
            strokeWidth="8"
            fill="none"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference - fill }}
            transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-mono text-2xl font-bold">
          {score}
        </div>
      </div>
      <div className="flex-1 space-y-2">
        <div className="h-4 w-full bg-ink/10 border-2 border-ink relative overflow-hidden">
          <motion.div
            className="absolute top-0 left-0 h-full bg-acid border-r-2 border-ink"
            initial={{ width: 0 }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
          />
        </div>
        <div className="flex justify-between font-mono text-xs uppercase text-ink/60">
          <span>Poor</span>
          <span>Excellent</span>
        </div>
      </div>
    </div>
  );
}

export function TechStackBars({ items = [] }: { items: any[] }) {
  // group by category and count
  const counts = items.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const sortedCategories = Object.entries(counts).sort((a, b) => (b[1] as number) - (a[1] as number));
  const max = Math.max(1, ...sortedCategories.map(([, c]) => c as number));

  return (
    <div className="mt-4 space-y-3">
      {sortedCategories.map(([cat, count], i) => (
        <div key={cat} className="space-y-1">
          <div className="flex justify-between font-mono text-xs uppercase text-ink/80">
            <span>{cat}</span>
            <span>{count as number}</span>
          </div>
          <div className="relative h-3 w-full border-2 border-ink overflow-hidden bg-paper">
            <motion.div
              className="absolute top-0 left-0 h-full bg-electric border-r-2 border-ink"
              initial={{ width: 0 }}
              animate={{ width: `${((count as number) / max) * 100}%` }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 * i }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StrengthsSplit({ strengths = [], concerns = [] }: { strengths: string[]; concerns: string[] }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-4">
      <div>
        <h4 className="font-mono text-[10px] tracking-widest uppercase mb-2 text-acid bg-ink inline-block px-1">Strengths ({strengths.length})</h4>
        <ul className="space-y-2 text-sm">
          {strengths.map((s, i) => (
            <motion.li
              key={`s-${i}`}
              className="flex items-start gap-2"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <span className="text-acid pt-1 opacity-70">↑</span>
              <span className="font-sans leading-tight">{s}</span>
            </motion.li>
          ))}
        </ul>
      </div>
      <div>
        <h4 className="font-mono text-[10px] tracking-widest uppercase mb-2 text-hot bg-ink inline-block px-1">Concerns ({concerns.length})</h4>
        <ul className="space-y-2 text-sm">
          {concerns.map((c, i) => (
            <motion.li
              key={`c-${i}`}
              className="flex items-start gap-2"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <span className="text-hot pt-1 opacity-70">↓</span>
              <span className="font-sans leading-tight">{c}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}
