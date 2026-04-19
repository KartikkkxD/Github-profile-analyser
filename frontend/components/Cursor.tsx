"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export default function Cursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { damping: 30, stiffness: 400, mass: 0.4 });
  const sy = useSpring(y, { damping: 30, stiffness: 400, mass: 0.4 });

  const [hover, setHover] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const lastTargetRef = useRef<Element | null>(null);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const target = document.elementFromPoint(e.clientX, e.clientY);
      if (target !== lastTargetRef.current) {
        lastTargetRef.current = target;
        const hoverEl = target?.closest('[data-cursor="hover"]');
        setHover(!!hoverEl);
        setLabel((hoverEl as HTMLElement | null)?.dataset.cursorLabel || null);
      }
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, [x, y]);

  return (
    <motion.div
      className="no-touch-cursor pointer-events-none fixed top-0 left-0 z-[9999] flex items-center justify-center"
      style={{
        x: sx,
        y: sy,
        translateX: "-50%",
        translateY: "-50%",
        mixBlendMode: "difference",
      }}
      animate={{
        width: hover ? 68 : 14,
        height: hover ? 68 : 14,
        backgroundColor: hover ? "#b8ff3a" : "#f5f1e8",
        borderRadius: hover ? 14 : 999,
      }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
    >
      {hover && label && (
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
          {label}
        </span>
      )}
    </motion.div>
  );
}
