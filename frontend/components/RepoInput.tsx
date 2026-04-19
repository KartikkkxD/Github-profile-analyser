"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Button from "./Button";
import { getRepoPreview, startAnalysis, type RepoPreview } from "@/lib/api";
import { out, snap } from "@/lib/motion";

const GITHUB_RE = /^https?:\/\/github\.com\/[^/\s]+\/[^/\s?#]+/i;

export default function RepoInput() {
  const [url, setUrl] = useState("");
  const [focused, setFocused] = useState(false);
  const [preview, setPreview] = useState<RepoPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    setErr(null);
    if (!GITHUB_RE.test(url)) {
      setPreview(null);
      return;
    }
    const h = setTimeout(async () => {
      const p = await getRepoPreview(url).catch(() => null);
      setPreview(p);
    }, 350);
    return () => clearTimeout(h);
  }, [url]);

  const onSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!GITHUB_RE.test(url) || loading) return;
    setLoading(true);
    setErr(null);
    try {
      const { jobId } = await startAnalysis(url);
      router.push(`/analyze/${jobId}`);
    } catch (e: any) {
      setErr(e.message);
      setLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-3xl">
      <motion.form
        onSubmit={onSubmit}
        animate={{
          rotate: focused ? 0 : -1.5,
          scale: focused ? 1.02 : 1,
        }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className="relative"
      >
        <div className="brut-border brut-shadow-lg bg-paper flex items-stretch">
          <div className="flex items-center gap-2 px-5 border-r-[3px] border-ink">
            <span className="h-3 w-3 bg-hot brut-border" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider">REPO://</span>
          </div>
          <input
            ref={inputRef}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="https://github.com/vercel/next.js"
            spellCheck={false}
            data-cursor="hover"
            data-cursor-label="type"
            className="flex-1 px-5 py-5 text-lg font-mono bg-transparent outline-none placeholder-ink/40 cursor-none"
          />
          <Button
            type="submit"
            tone="ink"
            size="lg"
            disabled={loading || !GITHUB_RE.test(url)}
            label={loading ? "..." : "analyze"}
            className="border-l-[3px] border-t-0 border-b-0 border-r-0 shadow-none hover:shadow-none disabled:opacity-50"
          >
            {loading ? "..." : "ANALYZE →"}
          </Button>
        </div>
      </motion.form>

      {err && (
        <div className="mt-4 brut-border bg-hot text-paper px-4 py-2 font-mono text-sm">
          {err}
        </div>
      )}

      <AnimatePresence>
        {preview && (
          <motion.div
            key={`${preview.owner}/${preview.repo}`}
            initial={{ opacity: 0, x: 60, rotate: 4 }}
            animate={{ opacity: 1, x: 0, rotate: 2.5 }}
            exit={{ opacity: 0, x: 60 }}
            transition={{ duration: 0.55, ease: out }}
            className="absolute -right-6 md:-right-10 top-full mt-8 w-[22rem] brut-border brut-shadow-lg bg-acid text-ink p-5"
          >
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-wider opacity-70">DETECTED</div>
              <motion.span
                animate={{ rotate: [0, 12, 0] }}
                transition={{ duration: 0.6, ease: snap, repeat: Infinity, repeatDelay: 2 }}
                className="font-mono text-[10px] font-bold"
              >
                ✦
              </motion.span>
            </div>
            <div className="mt-2 font-display text-2xl font-bold leading-tight">
              {preview.owner}/<span className="italic">{preview.repo}</span>
            </div>
            {preview.description && (
              <div className="mt-2 text-sm leading-snug opacity-85">{preview.description}</div>
            )}
            <div className="mt-3 flex gap-3 text-xs font-mono uppercase tracking-wider">
              {typeof preview.stars === "number" && <span>★ {preview.stars}</span>}
              {preview.language && <span>· {preview.language}</span>}
              {preview.default_branch && <span>· {preview.default_branch}</span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
