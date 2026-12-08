import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        botanical: {
          bg: "#F6FAF7",
          surface: "#FFFFFF",
          border: "#E1ECE4",
          emerald: "#059669",
          sage: "#E8F5EE",
          darkBg: "#0A1412",
          darkSurface: "#11201C",
          darkBorder: "#1E352F",
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
