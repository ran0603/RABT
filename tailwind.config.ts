import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#FFFFFF",
        surface: "#F6F5F5",
        "surface-border": "#E2E1E8",
        teal: {
          deep: "#1F3C88",
          forest: "#070D59",
          light: "#E4E9F6",
        },
        apricot: {
          muted: "#EE6F57",
          light: "#FDEDE9",
        },
        ink: "#070D59",
        // Colour scheme: #F6F5F5 ground, #EE6F57 accent, #1F3C88 primary, #070D59 deep
        paper: "#F6F5F5",
        line: {
          DEFAULT: "#E2E1E8",
          soft: "#ECEBF0",
          field: "#D3D3DD",
        },
        muted: {
          DEFAULT: "#4B5275",
          strong: "#2E3560",
          faint: "#6B7090",
        },
        brand: {
          DEFAULT: "#1F3C88",
          dark: "#070D59",
          tint: "#E4E9F6",
          wash: "#EDF0F9",
          ink: "#1A2F6B",
          line: "#C9D3EE",
        },
        accent: {
          DEFAULT: "#EE6F57",
          ink: "#070D59",
        },
        well: "#ECEBF0",
        retention: {
          strong: "#1F3C88",
          fading: "#A9B9E4",
          needs: "#EE6F57",
          stumble: "#A8341F",
          empty: "#ECEBF0",
        },
        coral: {
          bg: "#FDEDE9",
          line: "#F6CABF",
          ink: "#8A2B18",
          deep: "#A8341F",
        },
        navy: {
          bg: "#E7E8F3",
          ink: "#070D59",
        },
        danger: "#B3261E",
        slate: {
          DEFAULT: "#697370",
          light: "#9CA4A1",
          faint: "#F0F2F1",
        },
        sage: {
          DEFAULT: "#6D9B7B",
          light: "#EFF5F1",
          dark: "#4A6E55",
        },
        amber: {
          warm: "#D9822B",
          light: "#FDF2E7",
        }
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
        arabic: ["Amiri", "Traditional Arabic", "Scheherazade New", "serif"],
      },
      boxShadow: {
        subtle: "0 1px 3px rgba(7, 13, 89, 0.04), 0 1px 2px rgba(7, 13, 89, 0.02)",
        card: "0 2px 8px rgba(7, 13, 89, 0.06)",
        modal: "0 12px 32px rgba(7, 13, 89, 0.14)",
      },
      screens: {
        xs: "380px",
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
        "2xl": "1440px",
        "3xl": "1920px",
      },
    },
  },
  plugins: [],
};
export default config;
