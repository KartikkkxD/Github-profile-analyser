"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";

type CardProps = Omit<HTMLMotionProps<"div">, "ref"> & {
  rotation?: number;
  tone?: "paper" | "ink" | "acid" | "electric" | "lavender" | "hot";
  accent?: "acid" | "electric" | "lavender" | "hot" | null;
  interactive?: boolean;
};

const toneBg: Record<NonNullable<CardProps["tone"]>, string> = {
  paper: "bg-paper text-ink",
  ink: "bg-ink text-paper",
  acid: "bg-acid text-ink",
  electric: "bg-electric text-paper",
  lavender: "bg-lavender text-ink",
  hot: "bg-hot text-paper",
};

const accentBg: Record<Exclude<CardProps["accent"], null | undefined>, string> = {
  acid: "bg-acid",
  electric: "bg-electric",
  lavender: "bg-lavender",
  hot: "bg-hot",
};

const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    rotation = 0,
    tone = "paper",
    accent = null,
    interactive = false,
    className = "",
    style,
    children,
    ...rest
  },
  ref
) {
  return (
    <motion.div
      ref={ref}
      style={{ rotate: rotation, ...style }}
      whileHover={interactive ? { y: -4, rotate: rotation * 0.6 } : undefined}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className={[
        "relative brut-border brut-shadow",
        toneBg[tone],
        interactive ? "cursor-none hover:shadow-[14px_14px_0_0_#0a0a0a] transition-shadow" : "",
        className,
      ].join(" ")}
      {...rest}
    >
      {accent && <div className={`absolute left-0 top-0 h-full w-2 ${accentBg[accent]}`} />}
      {children as React.ReactNode}
    </motion.div>
  );
});

export default Card;
