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
        mining: {
          bg: "#0f172a",
          surface: "#1e293b",
          border: "#334155",
          amber: "#f59e0b",
          emerald: "#10b981",
          danger: "#ef4444",
        },
      },
    },
  },
  plugins: [],
};
export default config;
