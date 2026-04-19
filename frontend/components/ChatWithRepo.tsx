"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAnalysis } from "@/lib/analysisContext";
import { useChatStream } from "@/hooks/useChatStream";

export default function ChatWithRepo({ jobId, suggestedPrompts, rotation = 0, mode }: { jobId: string, suggestedPrompts: string[], rotation?: number, mode?: string }) {
  const { fileContext, removeFile, autoAsk, consumeAsk } = useAnalysis();
  const { messages, streaming, send } = useChatStream(jobId);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  // Handle auto-ask from FileTree clicks
  useEffect(() => {
    if (autoAsk && !streaming) {
      send(autoAsk.prompt, autoAsk.fileContext);
      consumeAsk();
    }
  }, [autoAsk, streaming, send, consumeAsk]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || streaming) return;
    send(input, fileContext);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <motion.div
      style={{ rotate: rotation }}
      className="brut-border brut-shadow bg-paper flex flex-col h-full relative overflow-hidden"
    >
      <div className="absolute top-0 left-0 w-full h-2 bg-electric z-10" />
      
      <div className="flex items-center gap-3 p-5 pb-2 shrink-0 border-b-2 border-ink/10">
        <span className="h-2 w-2 bg-ink" />
        <div className="font-mono text-[11px] uppercase tracking-widest">CHAT WITH REPO</div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 custom-scrollbar bg-ink/5">
        <div className="space-y-6">
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div className="font-mono text-[10px] text-ink/40 uppercase mb-1 px-1">
                {m.role}
              </div>
              <div
                className={`brut-border px-4 py-3 max-w-[85%] font-sans text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user" 
                    ? "bg-electric text-white ml-8" 
                    : "bg-paper text-ink mr-8 shadow-[4px_4px_0_0_#0a0a0a]"
                }`}
              >
                {m.content}
                {m.role === "assistant" && streaming && i === messages.length - 1 && (
                  <span className="inline-block w-2 l-2 ml-1 bg-ink animate-pulse" />
                )}
              </div>
            </motion.div>
          ))}
          <div ref={endRef} />
        </div>
      </div>

      <div className="p-4 shrink-0 bg-paper border-t-2 border-ink">
        {/* Suggested Prompts */}
        {messages.length === 0 && Array.isArray(suggestedPrompts) && suggestedPrompts.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {suggestedPrompts.map((p, i) => (
              <motion.button
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", delay: 0.8 + i * 0.1 }}
                whileHover={{ scale: 1.02, rotate: -1 }}
                onClick={() => send(p, fileContext)}
                className="brut-border bg-paper text-ink text-[11px] font-mono px-3 py-1.5 text-left hover:bg-ink/5 max-w-full truncate"
              >
                {p}
              </motion.button>
            ))}
          </div>
        )}

        {/* File Context Chips */}
        <AnimatePresence>
          {fileContext.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex flex-wrap gap-2 mb-3 overflow-hidden"
            >
              <div className="w-full text-[10px] font-mono text-ink/50 uppercase">Attached Context</div>
              {fileContext.map((file) => (
                <motion.div
                  key={file}
                  layout
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex items-center gap-1 bg-acid/20 border-2 border-ink px-2 py-1"
                >
                  <span className="font-mono text-[10px] truncate max-w-[150px]">{file.split('/').pop()}</span>
                  <button 
                    onClick={() => removeFile(file)}
                    className="hover:text-hot font-mono text-xs ml-1"
                  >
                    ×
                  </button>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={mode === "limited" ? "Ask basic structural questions (Limited Mode)..." : "Ask about the codebase..."}
            className="flex-1 brut-border bg-paper text-sm p-3 font-mono resize-none h-[52px] outline-none focus:bg-ink/5 transition-colors"
            disabled={streaming}
          />
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="submit"
            disabled={streaming || !input.trim()}
            className="brut-border bg-electric text-white px-6 font-mono text-xs uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed hover:bg-electric/90"
          >
            Send
          </motion.button>
        </form>
      </div>
    </motion.div>
  );
}
