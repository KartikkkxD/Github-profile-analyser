import type { Config } from "tailwindcss";

export default {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0a0a0a",
        paper: "#f5f1e8",
        electric: "#2d5eff",
        acid: "#b8ff3a",
        lavender: "#c9b8ff",
        hot: "#ff4d6d",
      },
      boxShadow: {
        brut: "8px 8px 0 0 #0a0a0a",
        "brut-sm": "4px 4px 0 0 #0a0a0a",
        "brut-lg": "12px 12px 0 0 #0a0a0a",
        "brut-xl": "16px 16px 0 0 #0a0a0a",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui"],
        sans: ["var(--font-sans)", "system-ui"],
        mono: ["var(--font-mono)", "ui-monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
