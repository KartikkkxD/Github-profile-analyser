"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";
import { snap } from "@/lib/motion";

type Props = Omit<HTMLMotionProps<"div">, "ref" | "onDrag"> & {
  layoutId: string;
  rotation?: number;
  tone?: "paper" | "ink" | "acid" | "electric" | "lavender";
  fill?: number; // 0..1 — how much acid fill for the loader state
  pulse?: boolean;
};

const toneBg: Record<NonNullable<Props["tone"]>, string> = {
  paper: "bg-paper",
  ink: "bg-ink",
  acid: "bg-acid",
  electric: "bg-electric",
  lavender: "bg-lavender",
};

const MorphBlock = forwardRef<HTMLDivElement, Props>(function MorphBlock(
  { layoutId, rotation = 0, tone = "paper", fill = 0, pulse, className = "", style, children, ...rest },
  ref
) {
  return (
    <motion.div
      ref={ref}
      layoutId={layoutId}
      style={{ rotate: rotation, ...style }}
      transition={{ duration: 0.52, ease: snap }}
      className={[
        "relative brut-border brut-shadow overflow-hidden",
        toneBg[tone],
        className,
      ].join(" ")}
      animate={pulse ? { scale: [1, 1.04, 1] } : undefined}
      {...rest}
    >
      <motion.div
        className="absolute left-0 bottom-0 w-full bg-acid"
        initial={false}
        animate={{ height: `${Math.min(100, Math.max(0, fill * 100))}%` }}
        transition={{ duration: 0.4, ease: snap }}
      />
      <div className="relative z-10">{children as React.ReactNode}</div>
    </motion.div>
  );
});

export default MorphBlock;
