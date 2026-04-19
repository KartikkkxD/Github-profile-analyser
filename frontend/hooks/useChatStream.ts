"use client";

import { useCallback, useRef, useState } from "react";
import { chat } from "@/lib/api";

type Msg = { role: "user" | "assistant"; content: string };

export function useChatStream(jobId: string) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const pendingRef = useRef<string>("");
  const rafRef = useRef<number | null>(null);

  const flush = useCallback(() => {
    if (!pendingRef.current) {
      rafRef.current = null;
      return;
    }
    const add = pendingRef.current;
    pendingRef.current = "";
    setMessages((prev) => {
      const next = [...prev];
      const last = next[next.length - 1];
      if (last?.role === "assistant") {
        next[next.length - 1] = { role: "assistant", content: last.content + add };
      } else {
        next.push({ role: "assistant", content: add });
      }
      return next;
    });
    rafRef.current = null;
  }, []);

  const send = useCallback(
    async (content: string, fileContext: string[]) => {
      if (!content.trim() || streaming) return;
      const userMsg: Msg = { role: "user", content };
      const history: Msg[] = [...messages, userMsg];
      setMessages([...history, { role: "assistant", content: "" }]);
      setStreaming(true);

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        await chat(
          jobId,
          history,
          fileContext,
          (chunk) => {
            pendingRef.current += chunk;
            if (rafRef.current == null) {
              rafRef.current = requestAnimationFrame(flush);
            }
          },
          ctrl.signal
        );
      } catch (err: any) {
        if (err.name !== "AbortError") {
          pendingRef.current += `\n\n[error: ${err.message}]`;
          if (rafRef.current == null) rafRef.current = requestAnimationFrame(flush);
        }
      } finally {
        if (pendingRef.current && rafRef.current == null) {
          rafRef.current = requestAnimationFrame(flush);
        }
        setStreaming(false);
      }
    },
    [jobId, messages, streaming, flush]
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { messages, streaming, send, stop };
}
