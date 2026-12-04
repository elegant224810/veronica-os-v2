import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        veronica: {
          bg: "#090414",
          surface: "#140929",
          panel: "#1c0e38",
          border: "#5b21b6",
          violet: "#a855f7",
          magenta: "#ec4899",
          cyan: "#38bdf8",
          muted: "#b7a4d6",
        },
      },
    },
  },
  plugins: [],
};

export default config;
