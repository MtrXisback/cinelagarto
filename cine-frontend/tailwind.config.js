/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        accent: {
          light: '#ff6b82',
          DEFAULT: '#ff3b5c',
          dark: '#e11d48',
        },
        lagarto: {
          light: '#86efac',
          DEFAULT: '#4ade80',
          dark: '#22c55e',
        },
        cinema: {
          black: '#000000',
          surface: '#0d0d0d',
          card: '#141414',
          line: 'rgba(255,255,255,0.1)',
          muted: 'rgba(255,255,255,0.55)',
          soft: 'rgba(255,255,255,0.75)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      maxWidth: {
        cinema: '90rem',
      },
      animation: {
        'fade-up': 'fadeUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};