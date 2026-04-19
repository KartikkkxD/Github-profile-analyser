"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

type AutoAsk = { prompt: string; fileContext: string[] };

type Ctx = {
  fileContext: string[];
  addFile: (path: string) => void;
  removeFile: (path: string) => void;
  clearFiles: () => void;
  autoAsk: AutoAsk | null;
  queueAsk: (a: AutoAsk) => void;
  consumeAsk: () => void;
  highlightedFile: string | null;
  setHighlightedFile: (p: string | null) => void;
};

const AnalysisCtx = createContext<Ctx | null>(null);

export function AnalysisProvider({ children }: { children: React.ReactNode }) {
  const [fileContext, setFileContext] = useState<string[]>([]);
  const [autoAsk, setAutoAsk] = useState<AutoAsk | null>(null);
  const [highlightedFile, setHighlightedFile] = useState<string | null>(null);

  const addFile = useCallback((path: string) => {
    setFileContext((prev) => (prev.includes(path) ? prev : [...prev, path]));
  }, []);
  const removeFile = useCallback((path: string) => {
    setFileContext((prev) => prev.filter((p) => p !== path));
  }, []);
  const clearFiles = useCallback(() => setFileContext([]), []);

  const queueAsk = useCallback((a: AutoAsk) => setAutoAsk(a), []);
  const consumeAsk = useCallback(() => setAutoAsk(null), []);

  const value = useMemo(
    () => ({
      fileContext,
      addFile,
      removeFile,
      clearFiles,
      autoAsk,
      queueAsk,
      consumeAsk,
      highlightedFile,
      setHighlightedFile,
    }),
    [fileContext, addFile, removeFile, clearFiles, autoAsk, queueAsk, consumeAsk, highlightedFile]
  );

  return <AnalysisCtx.Provider value={value}>{children}</AnalysisCtx.Provider>;
}

export function useAnalysis() {
  const v = useContext(AnalysisCtx);
  if (!v) throw new Error("useAnalysis must be used inside AnalysisProvider");
  return v;
}
