import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f5fb',
          100: '#dce8f5',
          200: '#bdd3ea',
          300: '#8fb4da',
          400: '#5a8ec6',
          500: '#3670b0',
          600: '#265894',
          700: '#1f4778',
          800: '#173a64',
          900: '#0c2d55',
          950: '#081d38'
        },
        paid: '#15803d',
        due: '#b45309',
        late: '#b91c1c',
        vacant: '#6b7280'
      },
      fontFamily: {
        sans: ['var(--font-app)', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};

export default config;
