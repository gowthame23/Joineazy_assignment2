/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#4F46E5',
          hover: '#4338CA',
          tint: '#EEF2FF',
        },
        accent: {
          DEFAULT: '#0D9488',
          tint: '#CCFBF1',
        },
        ink: {
          DEFAULT: '#0F172A',
          soft: '#1E293B',
        },
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        line: '#E2E8F0',
        text: {
          DEFAULT: '#0F172A',
          2: '#475569',
          3: '#94A3B8',
        },
        status: {
          notstarted: {
            fg: '#475569',
            bg: '#F1F5F9',
          },
          submitted: {
            fg: '#B45309',
            bg: '#FEF3C7',
          },
          acknowledged: {
            fg: '#15803D',
            bg: '#DCFCE7',
          },
          overdue: {
            fg: '#B91C1C',
            bg: '#FEE2E2',
          },
          late: {
            fg: '#C2410C',
            bg: '#FFEDD5',
          },
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '12px',
        '2xl': '16px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.06)',
        'card-hover': '0 8px 24px rgba(15, 23, 42, 0.08)',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-6px)' },
          '40%, 80%': { transform: 'translateX(6px)' },
        },
        pop: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        shake: 'shake 300ms ease-in-out',
        pop: 'pop 250ms ease-out',
        'fade-up': 'fade-up 200ms ease-out',
      },
    },
  },
  plugins: [],
}
