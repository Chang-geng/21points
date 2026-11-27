/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        felt: {
          950: '#0b1120',
          900: '#111a2e',
          800: '#1a2540',
          700: '#243354',
        },
        gold: '#f5c542',
      },
      fontFamily: {
        display: ['"Baloo 2"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'deal-in': {
          '0%': { transform: 'translateY(-30px) rotateY(90deg) scale(0.8)', opacity: '0' },
          '60%': { transform: 'translateY(0) rotateY(0deg) scale(1.05)', opacity: '1' },
          '100%': { transform: 'translateY(0) rotateY(0deg) scale(1)', opacity: '1' },
        },
        'pop-in': {
          '0%': { transform: 'scale(0.85)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'shield-pulse': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(245,197,66,0.55)' },
          '50%': { boxShadow: '0 0 22px 6px rgba(245,197,66,0.25)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'deal-in': 'deal-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pop-in': 'pop-in 0.3s ease-out both',
        'shield-pulse': 'shield-pulse 1.6s ease-in-out infinite',
        float: 'float 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
