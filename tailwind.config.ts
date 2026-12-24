import type { Config } from 'tailwindcss';
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { navy: '#0b1b4d', brand: { DEFAULT: '#0866f5', dark: '#0552c9', light: '#eaf3ff' }, line: '#e3ecfb' },
    boxShadow: { soft: '0 6px 24px -12px rgba(8,102,245,.18)' },
  } },
} satisfies Config;
