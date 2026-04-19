"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAnalysis } from "@/lib/analysisContext";
import { getFile } from "@/lib/api";

type Props = {
  tree: { path: string; role?: string; size?: number }[];
  jobId: string;
  rotation?: number;
};

export default function FileTree({ tree, jobId, rotation = 0 }: Props) {
  const { addFile, fileContext, queueAsk, setHighlightedFile, highlightedFile } = useAnalysis();
  const [hoverPath, setHoverPath] = useState<string | null>(null);
  const [previewContent, setPreviewContent] = useState<Record<string, string>>({});

  const handleHover = async (path: string) => {
    setHoverPath(path);
    if (!previewContent[path]) {
      try {
        const content = await getFile(jobId, path);
        if (content) {
          setPreviewContent((prev) => ({ ...prev, [path]: content }));
        }
      } catch {}
    }
  };

  const handleClick = (path: string) => {
    addFile(path);
    setHighlightedFile(path);
    queueAsk({
      prompt: "Explain this file and its role in the system",
      fileContext: [path],
    });
  };

  // Build a simple tree rendering based on paths
  const renderTree = () => {
    return tree.map((node, i) => {
      const parts = node.path.split("/");
      const name = parts[parts.length - 1];
      const depth = parts.length - 1;
      const indent = depth * 20 + (depth % 2) * 6;
      const isActive = fileContext.includes(node.path);
      const isHighlighted = highlightedFile === node.path;

      return (
        <motion.div
          key={node.path}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.03 }}
          style={{ paddingLeft: `${indent}px` }}
          className={`relative flex items-center group cursor-pointer transition-colors py-[2px] ${
            isHighlighted ? "bg-acid/20 border-l-2 border-ink" : "hover:bg-ink/5"
          }`}
          onMouseEnter={() => handleHover(node.path)}
          onMouseLeave={() => setHoverPath(null)}
          onClick={() => handleClick(node.path)}
        >
          <div className="flex items-center gap-2 truncate">
            <span className={`text-xs font-mono truncate ${isActive ? "text-ink font-bold" : "text-ink/70"}`}>
              {name}
            </span>
            {node.role && (
              <span className="text-[9px] font-mono uppercase bg-ink text-paper px-1 rounded-sm opacity-50 group-hover:opacity-100 transition-opacity">
                {node.role}
              </span>
            )}
            {isActive && <span className="text-acid text-xs">●</span>}
          </div>

          {/* Floating preview card */}
          {hoverPath === node.path && previewContent[node.path] && (
            <div className="absolute left-full top-0 ml-4 z-50 w-80 bg-paper brut-border brut-shadow p-3 pointer-events-none origin-left animate-in fade-in zoom-in-95 duration-150">
              <div className="text-[10px] font-mono text-ink/50 mb-2 truncate border-b-2 border-ink/10 pb-1">
                {node.path}
              </div>
              <pre className="text-xs font-mono whitespace-pre-wrap overflow-hidden leading-tight text-ink max-h-48">
                {previewContent[node.path].split("\n").slice(0, 15).join("\n")}
                {previewContent[node.path].split("\n").length > 15 && "\n..."}
              </pre>
            </div>
          )}
        </motion.div>
      );
    });
  };

  return (
    <motion.div
      style={{ rotate: rotation }}
      className="brut-border brut-shadow bg-paper p-5 h-full flex flex-col relative"
    >
      <div className="flex items-center gap-3 mb-4 shrink-0">
        <span className="h-2 w-2 bg-ink" />
        <div className="font-mono text-[11px] uppercase tracking-widest">FILE TREE</div>
      </div>
      
      {tree.length === 0 ? (
        <div className="flex-1 flex items-center justify-center font-mono text-xs text-ink/50 uppercase">
          Building tree...
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pr-4 -mr-4 custom-scrollbar">
          <div className="space-y-[1px] relative pb-20">
            {renderTree()}
          </div>
        </div>
      )}
    </motion.div>
  );
}
