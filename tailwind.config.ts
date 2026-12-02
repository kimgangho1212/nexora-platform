import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", lg: "2rem" }, screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        navy: { DEFAULT: "rgb(var(--c-navy-800) / <alpha-value>)", 900: "rgb(var(--c-navy-900) / <alpha-value>)", 800: "rgb(var(--c-navy-800) / <alpha-value>)", 700: "rgb(var(--c-navy-700) / <alpha-value>)", 50: "rgb(var(--c-navy-50) / <alpha-value>)" },
        primary: { DEFAULT: "rgb(var(--c-primary) / <alpha-value>)", hover: "rgb(var(--c-primary-hover) / <alpha-value>)", soft: "rgb(var(--c-primary-soft) / <alpha-value>)" },
        accent: { DEFAULT: "rgb(var(--c-accent) / <alpha-value>)" },
        gold: { DEFAULT: "rgb(var(--c-gold) / <alpha-value>)", hover: "rgb(var(--c-gold-hover) / <alpha-value>)", soft: "rgb(var(--c-gold-soft) / <alpha-value>)", dark: "rgb(var(--c-gold-dark) / <alpha-value>)" },
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        ink: { DEFAULT: "#1F2937", muted: "#4B5563", subtle: "#6B7280" },
        line: "rgb(var(--c-line) / <alpha-value>)",
        success: "#15803D",
        warning: "#B45309",
        danger: "#B91C1C",
      },
      fontFamily: {
        sans: ["Pretendard Variable", "Pretendard", "Inter", "Noto Sans KR", "Noto Sans SC", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,43,78,0.04), 0 4px 16px rgba(16,43,78,0.06)",
        lift: "0 8px 28px rgba(16,43,78,0.12)",
      },
      borderRadius: { xl: "0.875rem" },
    },
  },
  plugins: [],
} satisfies Config;
