/** @type {import('tailwindcss').Config} */

// Theme colours are plain CSS variables so they can be switched at runtime.
// Wrapping them in color-mix keeps Tailwind opacity modifiers such as
// `text-muted/70` working without duplicating every colour as RGB channels.
const themed = (name) => ({ opacityValue }) =>
  opacityValue === undefined
    ? `var(${name})`
    : `color-mix(in srgb, var(${name}) calc(${opacityValue} * 100%), transparent)`

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        background: themed('--bg'),
        surface: themed('--surface'),
        card: themed('--card'),
        foreground: themed('--text'),
        muted: themed('--muted'),
        border: themed('--border'),
        primary: themed('--primary'),
        'primary-hover': themed('--primary-hover'),
        'primary-soft': themed('--primary-soft'),
        'primary-bright': themed('--primary-bright'),
        // Readable red for text/icons (bright in dark); fills keep `primary`.
        'primary-text': themed('--primary-text'),
        'border-strong': themed('--border-strong'),
        overlay: themed('--overlay'),
      },
      fontFamily: {
        display: ['"Playfair Display"', '"Playfair Fallback"', 'Georgia', 'serif'],
        sans: ['"Mona Sans"', '"Mona Sans Fallback"', 'system-ui', 'sans-serif'],
        arabic: ['"IBM Plex Sans Arabic"', '"IBM Plex Sans Arabic Fallback"', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        site: '1280px',
      },
      borderRadius: {
        card: 'var(--radius-card)',
        control: 'var(--radius-control)',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        lift: 'var(--shadow-lift)',
        drawer: 'var(--shadow-drawer)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(12px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in .25s ease-out',
        'slide-up': 'slide-up .45s cubic-bezier(.22,.61,.36,1)',
        'slide-in-right': 'slide-in-right .35s cubic-bezier(.22,.61,.36,1)',
        'slide-in-left': 'slide-in-left .3s cubic-bezier(.22,.61,.36,1)',
        'toast-in': 'toast-in .25s ease-out',
        'scale-in': 'scale-in .2s ease-out',
      },
    },
  },
  plugins: [],
}
