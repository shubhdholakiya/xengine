import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./pages/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef6ff",
          100: "#daebff",
          200: "#b7d9ff",
          300: "#8abfff",
          400: "#5397ff",
          500: "#1f6cff",
          600: "#124ee0",
          700: "#103eba",
          800: "#142f87",
          900: "#132a6b"
        }
      }
    }
  },
  plugins: []
};

export default config;
