/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#18231f',
        muted: '#75817b',
        emerald: { 50: '#ecfdf5', 100: '#d1fae5', 500: '#10b981', 600: '#059669', 700: '#047857' },
      },
      boxShadow: {
        card: '0 8px 28px rgba(29, 49, 39, 0.045)',
        pop: '0 20px 70px rgba(17, 35, 27, 0.16)',
      },
    },
  },
  plugins: [],
};
