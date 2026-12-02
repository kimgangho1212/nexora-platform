import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", lg: "2rem" }, screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        navy: { DEFAULT: "#102B4E", 900: "#0A1C34", 800: "#102B4E", 700: "#1A3A63", 50: "#EEF2F8" },
        primary: { DEFAULT: "#2459A6", hover: "#1D4A8C", soft: "#E8EFF9" },
        accent: { DEFAULT: "#3B82F6" },
        gold: { DEFAULT: "#B8965A", soft: "#F6F0E4", dark: "#8C6D37" },
        surface: "#F5F7FA",
        ink: { DEFAULT: "#1F2937", muted: "#4B5563", subtle: "#6B7280" },
        line: "#E3E8EF",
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
