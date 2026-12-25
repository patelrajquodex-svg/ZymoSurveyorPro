/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: { fontFamily: { sans: ['"Archivo Variable"', 'system-ui', 'sans-serif'], mono: ['"Azeret Mono Variable"', 'ui-monospace', 'monospace'] } } },
  plugins: [],
};
