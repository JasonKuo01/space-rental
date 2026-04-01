import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#fdf6f0',
          100: '#faeade',
          200: '#f5d0b5',
          300: '#ecaa7e',
          400: '#e2814a',
          500: '#d96228',
          600: '#c44d1d',
          700: '#a33a18',
          800: '#83301a',
          900: '#6a2918',
          950: '#3a130a',
        },
        warm: {
          50:  '#faf8f5',
          100: '#f5f0ea',
          200: '#e8ddd0',
          300: '#d4c3ab',
          400: '#bda283',
          500: '#a8876a',
          600: '#8f6e55',
          700: '#745847',
          800: '#5e483c',
          900: '#4e3c34',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
