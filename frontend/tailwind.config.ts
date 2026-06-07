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
        navy: {
          900: "#0e1a12",
          800: "#131f16",
          700: "#1a2a1e",
          600: "#243328",
        },
        gold: {
          500: "#c8f07a",
          400: "#b8e060",
          300: "#daf9a0",
        },
      },
      fontFamily: {
        serif: ["'Cormorant Garamond'", "Georgia", "serif"],
        sans:  ["'DM Sans'", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
