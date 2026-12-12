import type { Config } from 'tailwindcss'
import typography from '@tailwindcss/typography'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: { DEFAULT: '1.25rem', lg: '2rem' }, screens: { '2xl': '1280px' } },
    extend: {
      colors: {
        gold: { DEFAULT: '#CBB528', dark: '#A8951C', light: '#E3D57A' },
        obsidian: { DEFAULT: '#17110C', soft: '#2A221B' },
        cream: { DEFAULT: '#F7F0DF', dark: '#EFE5CC' },
        terracotta: { DEFAULT: '#8C4836', light: '#B0675282' },
        sand: '#E9E4D9',
        ink: '#3A3731',
        border: '#E2DCCD',
        ring: '#CBB528',
        background: '#FFFDF8',
        foreground: '#17110C',
        muted: { DEFAULT: '#F3EEE3', foreground: '#6B655A' },
        destructive: { DEFAULT: '#B3261E', foreground: '#FFFFFF' },
        success: '#2F6B3F',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      fontSize: { base: ['1.0625rem', { lineHeight: '1.8' }] },
      borderRadius: { lg: '0.75rem', md: '0.5rem', sm: '0.375rem' },
      boxShadow: { soft: '0 8px 30px -12px rgba(23,17,12,0.18)' },
    },
  },
  plugins: [typography],
}
export default config
