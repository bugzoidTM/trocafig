/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0A0A0A",
        surface: "#141414",
        "surface-2": "#161616",
        line: "#262626",
        lime: "#9AE600",
        coral: "#FF6A3D",
        title: "#FAFAFA",
        muted: "#A3A3A3",
        faint: "#737373",
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
      // O app inteiro usa font-500/600/700, que NÃO são utilitários nativos do
      // Tailwind (o padrão é font-medium/semibold/bold). Sem isto, nenhuma
      // classe de peso gerava CSS e todo texto caía em 400.
      fontWeight: {
        500: "500",
        600: "600",
        700: "700",
      },
      borderRadius: {
        card: "12px",
        btn: "8px",
        input: "10px",
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.2,0.8,0.2,1)",
      },
      keyframes: {
        pop: {
          "0%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.05)" },
          "100%": { transform: "scale(1)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "toast-in": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        pop: "pop 150ms cubic-bezier(0.2,0.8,0.2,1)",
        "fade-up": "fade-up 200ms cubic-bezier(0.2,0.8,0.2,1)",
        "toast-in": "toast-in 200ms cubic-bezier(0.2,0.8,0.2,1)",
      },
    },
  },
  plugins: [],
};
