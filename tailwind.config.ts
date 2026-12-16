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
        surface: "#F7F8F7",
        "surface-border": "#E4E7E5",
        teal: {
          deep: "#176B68",
          forest: "#124B4A",
          light: "#EAF3F2",
        },
        apricot: {
          muted: "#E7A66B",
          light: "#FDF5ED",
        },
        ink: "#1E2B29",
        // Calm redesign palette
        paper: "#F8F5EF",
        line: {
          DEFAULT: "#E7E1D6",
          soft: "#EFEAE0",
          field: "#DDD5C7",
        },
        muted: {
          DEFAULT: "#56635F",
          strong: "#3E4B48",
          faint: "#8A938F",
        },
        brand: {
          DEFAULT: "#176B68",
          dark: "#0F4F4D",
          tint: "#E3F0EE",
          wash: "#EAF2EF",
          ink: "#1E4D47",
        },
        well: "#F1ECE3",
        retention: {
          strong: "#1F7A6C",
          fading: "#9FCFC3",
          needs: "#E3AE3E",
          stumble: "#C2410C",
          empty: "#EFEAE0",
        },
        gold: {
          bg: "#FBF3E2",
          line: "#F0E0BC",
          ink: "#7A5410",
          deep: "#8A5F0F",
        },
        plum: {
          bg: "#EEEAF6",
          ink: "#5B4B8A",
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
        subtle: "0 1px 3px rgba(32, 38, 37, 0.04), 0 1px 2px rgba(32, 38, 37, 0.02)",
        card: "0 2px 8px rgba(32, 38, 37, 0.06)",
        modal: "0 12px 32px rgba(18, 75, 74, 0.12)",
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
