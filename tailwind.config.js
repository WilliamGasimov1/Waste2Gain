/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: '#253630',
        leaf: '#3b9579',
        mist: '#e7f2ed',
        paper: '#f8f7f2',
      },
    },
  },
  plugins: [],
};