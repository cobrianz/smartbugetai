/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0F1B2D",       // deep navy — primary text / headers
        slate: {
          850: "#16233A",
        },
        surface: "#F7F8FA",    // page background
        card: "#FFFFFF",
        line: "#E4E7EC",
        teal: {
          DEFAULT: "#0E7C7B",  // primary accent — growth / savings
          light: "#E4F5F4",
          dark: "#0A5E5D",
        },
        amber: {
          DEFAULT: "#C77B27",  // warning / near-budget
          light: "#FBEEE0",
        },
        coral: {
          DEFAULT: "#C1443B",  // over-budget / expense
          light: "#FBE9E7",
        },
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        sans: ["'Inter'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
      borderRadius: {
        card: "10px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 27, 45, 0.06), 0 1px 1px rgba(15, 27, 45, 0.04)",
      },
    },
  },
  plugins: [],
};
