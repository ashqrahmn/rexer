/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Poppins", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        brand: {
          primary: "var(--color-brand-primary)",
          "primary-hover": "var(--color-brand-primary-hover)",
          secondary: "var(--color-brand-secondary)",
        },
        surface: {
          canvas: "var(--color-surface-canvas)",
          elevated: "var(--color-surface-elevated)",
          muted: "var(--color-surface-muted)",
          hover: "var(--color-surface-hover)",
          overlay: "var(--color-surface-overlay)",
          inverse: "var(--color-surface-inverse)",
        },
        content: {
          primary: "var(--color-content-primary)",
          secondary: "var(--color-content-secondary)",
          muted: "var(--color-content-muted)",
          subtle: "var(--color-content-subtle)",
          icon: "var(--color-content-icon)",
          inverse: "var(--color-content-inverse)",
        },
        border: {
          subtle: "var(--color-border-subtle)",
          default: "var(--color-border-default)",
          strong: "var(--color-border-strong)",
        },
        status: {
          danger: "var(--color-status-danger)",
          "danger-hover": "var(--color-status-danger-hover)",
        },
        note: {
          default: "var(--color-note-default)",
          lavender: "var(--color-note-lavender)",
          cream: "var(--color-note-cream)",
          sky: "var(--color-note-sky)",
          rose: "var(--color-note-rose)",
        },
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        pill: "var(--radius-pill)",
      },
      boxShadow: {
        nav: "var(--shadow-nav)",
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
        modal: "var(--shadow-modal)",
        popover: "var(--shadow-popover)",
      },
    },
  },
  plugins: [],
}

