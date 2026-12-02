import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#003180",
        "primary-container": "#0046b0",
        secondary: "#00677d",
        "secondary-container": "#50d9fe",
        background: "#f7f9fb",
        surface: "#f7f9fb",
        "surface-bright": "#f7f9fb",
        "surface-dim": "#d8dadc",
        "surface-container-lowest": "#ffffff",
        "surface-container-low": "#f2f4f6",
        "surface-container": "#eceef0",
        "surface-container-high": "#e6e8ea",
        "surface-container-highest": "#e0e3e5",
        "surface-variant": "#e0e3e5",
        outline: "#737784",
        "outline-variant": "#c3c6d5",
        "on-surface": "#191c1e",
        "on-surface-variant": "#434653",
        error: "#ba1a1a",
        "error-container": "#ffdad6",
        "on-error-container": "#93000a",
        "secondary-fixed": "#b3ebff",
        "on-secondary-fixed": "#001f27",
        "secondary-fixed-dim": "#4cd6fb",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "var(--font-inter)", "sans-serif"],
        headline: ["var(--font-outfit)", "var(--font-jakarta)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
      },
      spacing: {
        "0.2": "0.05rem",
        "4.5": "1.125rem",
        "9.5": "2.375rem",
        "10.5": "2.625rem",
        "13": "3.25rem",
        "15": "3.75rem",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      scale: {
        "98": "0.98",
        "108": "1.08",
        "115": "1.15",
      },
      transitionDuration: {
        "250": "250ms",
        "400": "400ms",
      },
      dropShadow: {
        xs: "0 1px 1px rgba(15, 23, 42, 0.06)",
      },
      boxShadow: {
        "2xs": "0 1px 1px 0 rgba(15, 23, 42, 0.04)",
        xs: "0 1px 2px 0 rgba(15, 23, 42, 0.05)",
        panel: "0 32px 48px -4px rgba(25, 28, 30, 0.06)",
        liquid: "0 24px 60px -15px rgba(15, 23, 42, 0.12), inset 0 1.5px 1px rgba(255, 255, 255, 0.85), inset 0 -1px 1.5px rgba(56, 189, 248, 0.22)",
        "liquid-dark": "0 28px 70px -16px rgba(0, 0, 0, 0.78), inset 0 1px 1px rgba(255, 255, 255, 0.30), inset 0 -1px 1.5px rgba(56, 189, 248, 0.24)",
      },
      backgroundImage: {
        kinetic: "linear-gradient(135deg, #003180 0%, #0046b0 100%)",
        danger: "linear-gradient(135deg, #ba1a1a 0%, #93000a 100%)",
        "liquid-sheen": "linear-gradient(135deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.06) 45%, rgba(56,189,248,0.12) 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
