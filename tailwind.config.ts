import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/providers/**/*.{ts,tsx}",
    "./src/hooks/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#4f46e5",
          foreground: "#f5f4ff",
        },
      },
      boxShadow: {
        card: "0 20px 45px -28px rgba(15, 23, 42, 0.6)",
      },
    },
  },
  plugins: [],
};

export default config;

