import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#08080b",
        "ink-2": "#121217",
        "ink-3": "#17171e",
        panel: "#17171e",
        line: "#292930",
        "line-strong": "#3a3a45",
        muted: "#a1a1aa",
        dim: "#71717a",
        // Primary action palette (green → cyan)
        lime: "#7c5cff",
        green: "#22c55e",
        cyan: "#22d3ee",
        // Demoted accents (functional use only)
        violet: "#7c5cff",
        magenta: "#e879f9",
        mint: "#7ee2b8",
        amber: "#f2c46d",
        rose: "#f28b9b"
      },
      fontFamily: {
        display: ["var(--font-display)", "ui-sans-serif", "sans-serif"],
        sans: ["var(--font-sans)", "ui-sans-serif", "sans-serif"]
      },
      boxShadow: {
        card: "0 12px 40px rgba(0,0,0,.35)",
        "inner-line": "inset 0 1px 0 rgba(255,255,255,.04)",
        btn: "0 4px 18px rgba(74,222,128,.18)"
      },
      borderRadius: {
        "4xl": "2rem"
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" }
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" }
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" }
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" }
        },
        pulseSoft: {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: ".55" }
        }
      },
      animation: {
        marquee: "marquee 38s linear infinite",
        "spin-slow": "spin-slow 14s linear infinite",
        shimmer: "shimmer 2.4s linear infinite",
        float: "float 7s ease-in-out infinite",
        "pulse-soft": "pulseSoft 2.2s ease-in-out infinite"
      },
      transitionTimingFunction: {
        swift: "cubic-bezier(.22,1,.36,1)"
      }
    }
  },
  plugins: []
};

export default config;
