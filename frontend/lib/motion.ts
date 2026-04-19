import type { Transition, Variants } from "framer-motion";

export const snap = [0.85, 0, 0.15, 1];
export const out = [0.16, 1, 0.3, 1];
export const soft = [0.25, 0.8, 0.25, 1];

export const spring = { type: "spring" as const, stiffness: 600, damping: 24 };
export const springSoft = { type: "spring" as const, stiffness: 300, damping: 28 };

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -40 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: out } },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 40 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: out } },
};

export const slideInDown: Variants = {
  hidden: { opacity: 0, y: -40 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: out } },
};

export const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.9, rotate: -4 },
  show: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: { type: "spring", stiffness: 400, damping: 22 },
  },
};

// Deterministic jitter based on a seed (component identity).
export function jitterRotation(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = ((h << 5) - h + seed.charCodeAt(i)) | 0;
  const n = Math.abs(h) % 1000;
  return ((n / 1000) - 0.5) * 4; // -2° to +2°
}
