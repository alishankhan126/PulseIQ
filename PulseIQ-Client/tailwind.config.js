module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './index.js'],
  presets: [require('nativewind/preset')],
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
        },
        success: { 500: '#22C55E', 100: '#DCFCE7' },
        warning: { 500: '#F59E0B', 100: '#FEF3C7' },
        danger: { 500: '#EF4444', 100: '#FEE2E2' },
      },
    },
  },
  plugins: [],
};
