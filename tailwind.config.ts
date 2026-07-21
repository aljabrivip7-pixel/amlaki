import type { Config } from 'tailwindcss';

// Design tokens — premium real-estate palette:
// deep charcoal shell, warm ivory canvas, white surfaces, bronze accent.
const ink = {
  50: '#F4F5F4',
  100: '#E9ECEB',
  200: '#D3D8D8',
  300: '#B3BBBD',
  400: '#8B9598',
  500: '#667174', // secondary text
  600: '#4C585B',
  700: '#374144',
  800: '#242B2D', // dark secondary
  900: '#151A1C', // deep charcoal (sidebar / primary)
  950: '#0E1213'
};

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink,
        // legacy alias — existing pages use navy-*; it now resolves to the ink ramp
        navy: ink,
        ivory: {
          DEFAULT: '#F7F5F0',
          deep: '#EFECE3'
        },
        sand: {
          DEFAULT: '#D9C7A6',
          light: '#EFE6D4'
        },
        bronze: {
          50: '#F9F4EC',
          100: '#F2E7D8',
          200: '#E3CDAE',
          400: '#BE8D57',
          500: '#A8743E', // accent
          600: '#8C5E30', // hover
          700: '#744D26'
        },
        mist: {
          DEFAULT: '#B8C8CC',
          light: '#E4ECEE',
          dark: '#7C9297'
        },
        line: '#E4E5E1',
        body: '#182022',
        muted: '#667174',
        success: { DEFAULT: '#237A57', soft: '#E7F2EC', strong: '#1B5F44' },
        warning: { DEFAULT: '#C27A22', soft: '#F9EFE1', strong: '#9A6019' },
        danger: { DEFAULT: '#C44848', soft: '#F9E9E9', strong: '#A03A3A' },
        info: { DEFAULT: '#376F8A', soft: '#E7F0F4', strong: '#2C596E' }
      },
      fontFamily: {
        sans: ['var(--font-en)', 'var(--font-ar)', 'system-ui', 'sans-serif'],
        arabic: ['var(--font-ar)', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        card: '0 1px 2px rgba(21, 26, 28, 0.04), 0 4px 16px rgba(21, 26, 28, 0.04)',
        raised: '0 2px 6px rgba(21, 26, 28, 0.06), 0 12px 32px rgba(21, 26, 28, 0.08)'
      },
      borderRadius: {
        card: '12px',
        control: '9px'
      }
    }
  },
  plugins: []
};

export default config;
