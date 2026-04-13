/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  theme: {
    extend: {
      colors: {
        felt: {
          DEFAULT: '#1a5c2a',
          light: '#227a35',
          dark: '#0e3d18',
        },
        rail: '#2a1a0a',
        chip: {
          red: '#cc2222',
          blue: '#2244cc',
          green: '#22aa44',
          black: '#1a1a1a',
        },
        gold: '#d4a017',
      },
      fontFamily: {
        display: ['Georgia', 'serif'],
        mono: ['Menlo', 'monospace'],
      },
      animation: {
        'card-flip': 'cardFlip 0.4s ease-out',
        'chip-slide': 'chipSlide 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2s infinite',
        'deal': 'deal 0.3s ease-out',
      },
      keyframes: {
        cardFlip: {
          '0%': { transform: 'rotateY(90deg)', opacity: '0' },
          '100%': { transform: 'rotateY(0deg)', opacity: '1' },
        },
        chipSlide: {
          '0%': { transform: 'translateY(-20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        deal: {
          '0%': { transform: 'translateY(-100px) scale(0.5)', opacity: '0' },
          '100%': { transform: 'translateY(0) scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
