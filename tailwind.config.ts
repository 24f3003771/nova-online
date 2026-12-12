import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  // Background blur is re-computed on every scrolled frame. Panels here sit on a smooth gradient, so it showed nothing.
  corePlugins: { backdropFilter: false, backdropBlur: false },
  theme: {
    extend: {
      // `transition-all` would also animate shadows, filters and layout; these are the ones that stay smooth
      transitionProperty: { all: 'color, background-color, border-color, opacity, transform' },
      colors: {
        // Same values as the variables at the top of src/app/globals.css
        nova: {
          ink: '#3B0A2A',
          bg: '#FFF1F5',
          navy: '#FFFFFF',
          surface: '#FFFFFF',
          border: 'rgba(59, 10, 42, 0.14)',
          primary: '#D6115E',
          'primary-light': '#B50C4E',
          accent: '#A34700',
          'accent-light': '#8A3C00',
          success: '#166B3A',
          warning: '#8A5200',
          danger: '#B91C1C',
          leaf: '#1E6B3C',
          muted: '#74506A',
          text: '#3B0A2A',
          'text-dim': '#5B2E4B',
        },
        royalNavy: { DEFAULT: '#3B0A2A', dark: '#3B0A2A' },
        festiveGold: { DEFAULT: '#FFC414' },
      },
      fontFamily: {
        sans: ['var(--font-montserrat)', 'sans-serif'],
        display: ['var(--font-yatra)', 'cursive'],
        festiveCaps: ['Samarkan', 'sans-serif'],
      },
      boxShadow: { glass: '0 24px 60px rgba(59,10,42,.28)' },
      animation: {
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-right': 'slideRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fadeIn 0.3s ease-out',
      },
      keyframes: {
        slideUp: { '0%': { transform: 'translateY(20px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        slideRight: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(0)' } },
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
      },
    },
  },
  plugins: [],
};

export default config;
