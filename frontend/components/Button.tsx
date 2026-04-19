"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";

type Tone = "ink" | "electric" | "acid" | "lavender" | "hot" | "paper";

type ButtonProps = Omit<HTMLMotionProps<"button">, "ref"> & {
  tone?: Tone;
  size?: "sm" | "md" | "lg";
  label?: string;
};

const toneClasses: Record<Tone, string> = {
  ink: "bg-ink text-paper",
  electric: "bg-electric text-paper",
  acid: "bg-acid text-ink",
  lavender: "bg-lavender text-ink",
  hot: "bg-hot text-paper",
  paper: "bg-paper text-ink",
};

const sizeClasses = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-8 py-4 text-lg",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { tone = "ink", size = "md", label, className = "", children, ...rest },
  ref
) {
  return (
    <motion.button
      ref={ref}
      data-cursor="hover"
      data-cursor-label={label || "click"}
      whileHover={{ skewX: -2, y: -2 }}
      whileTap={{ scale: 0.94, skewX: 0, y: 0 }}
      transition={{ type: "spring", stiffness: 700, damping: 22 }}
      className={[
        "brut-border brut-shadow font-display font-bold uppercase tracking-wider",
        "select-none cursor-none transition-shadow",
        "hover:shadow-[12px_12px_0_0_#0a0a0a]",
        "active:shadow-[2px_2px_0_0_#0a0a0a]",
        toneClasses[tone],
        sizeClasses[size],
        className,
      ].join(" ")}
      {...rest}
    >
      {children}
    </motion.button>
  );
});

export default Button;
