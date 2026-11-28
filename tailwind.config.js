/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#070a0f',
          900: '#0b1018',
          850: '#0f1622',
          800: '#141c2b',
          700: '#1c2738',
          600: '#283449',
          500: '#3a4a63',
        },
        neon: {
          50: '#e7fff0',
          100: '#c2ffd9',
          200: '#84ffae',
          300: '#4dff8a',
          400: '#1ff76d',
          500: '#06e85e',
          600: '#02c249',
          700: '#01993b',
          800: '#067634',
          900: '#0a5c2e',
        },
        grape: {
          50: '#f5ecff',
          100: '#ecd6ff',
          200: '#d8b0ff',
          300: '#bf85ff',
          400: '#a35cff',
          500: '#8b3df0',
          600: '#7a29db',
          700: '#651fb8',
          800: '#521c95',
          900: '#431a78',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        neon: '0 0 0 1px rgba(6,232,94,0.25), 0 0 24px -6px rgba(6,232,94,0.55)',
        grape: '0 0 0 1px rgba(163,92,255,0.25), 0 0 24px -6px rgba(163,92,255,0.55)',
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 30px -12px rgba(0,0,0,0.7)',
      },
      backgroundImage: {
        'grid-dark':
          'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
      },
      keyframes: {
        pulseGlow: {
          '0%,100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        slideIn: {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        pulseGlow: 'pulseGlow 2.4s ease-in-out infinite',
        slideIn: 'slideIn 0.25s ease-out',
        fadeUp: 'fadeUp 0.3s ease-out',
      },
    },
  },
  plugins: [],
};
