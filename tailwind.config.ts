import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Design tokens populated in P1 by design-lead
      colors: {
        // Core palette
        surface: {
          DEFAULT: "#0a0a0a",
          raised: "#141414",
          overlay: "#1a1a1a",
        },
        accent: {
          blue: "#0a45ff",
          cyan: "#22d3ee",
          yellow: "#d4a843", // Muted yellow — primary accent per visual addendum
        },
        text: {
          primary: "rgba(255, 255, 255, 0.95)",
          secondary: "rgba(255, 255, 255, 0.60)",
          muted: "rgba(255, 255, 255, 0.40)",
        },
      },
      fontFamily: {
        // Placeholder families — final selection in P1
        display: ["var(--font-display)", "monospace"],
        mono: ["var(--font-mono)", "monospace"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
