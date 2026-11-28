/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      colors: {
        obsidian: "#080D18",
        panel: "#111827",
        panelElevated: "#162033",
        cyanAccent: "#06B6D4",
      },
    },
  },
  plugins: [],
};

