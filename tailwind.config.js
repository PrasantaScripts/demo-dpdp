/** @type {import('tailwindcss').Config} */

// Colours are OKLCH channels from src/styles/tokens.css (docs/DESIGN.md §2).
// `withAlpha` lets Tailwind opacity modifiers work: bg-primary/10.
const withAlpha = (token) => `oklch(var(--${token}) / <alpha-value>)`;
// Borders carry their own alpha (dark theme uses white at 10% / 34%).
const withTokenAlpha = (token) => `oklch(var(--${token}) / var(--${token}-alpha))`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        background: withAlpha('background'),
        foreground: withAlpha('foreground'),
        card: { DEFAULT: withAlpha('card'), foreground: withAlpha('card-foreground') },
        popover: { DEFAULT: withAlpha('popover'), foreground: withAlpha('popover-foreground') },
        muted: { DEFAULT: withAlpha('muted'), foreground: withAlpha('muted-foreground') },
        border: withTokenAlpha('border'),
        input: withTokenAlpha('input'),
        ring: withAlpha('ring'),
        primary: { DEFAULT: withAlpha('primary'), foreground: withAlpha('primary-foreground') },
        accent: { DEFAULT: withAlpha('accent'), foreground: withAlpha('accent-foreground') },
        sidebar: {
          DEFAULT: withAlpha('sidebar'),
          foreground: withAlpha('sidebar-foreground'),
          accent: withAlpha('sidebar-accent'),
          border: withTokenAlpha('sidebar-border')
        },
        critical: { DEFAULT: withAlpha('critical'), soft: withAlpha('critical-soft'), 'on-solid': withAlpha('critical-on-solid') },
        warning: { DEFAULT: withAlpha('warning'), soft: withAlpha('warning-soft') },
        success: { DEFAULT: withAlpha('success'), soft: withAlpha('success-soft') },
        info: { DEFAULT: withAlpha('info'), soft: withAlpha('info-soft') },
        chart: {
          1: withAlpha('chart-1'),
          2: withAlpha('chart-2'),
          3: withAlpha('chart-3'),
          4: withAlpha('chart-4'),
          5: withAlpha('chart-5')
        },

        // The one legacy name left: `bg-bg` in app/RequireAuth.jsx and
        // app/SetupGate.jsx, which the redesign does not edit. Same as background.
        bg: withAlpha('background')
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)']
      },
      fontSize: {
        // DESIGN.md §4: 12 · 13 · 14 · 16 · 20 · 28 · 36 (px), fixed.
        xs: ['12px', '16px'],
        sm: ['13px', '18px'],
        base: ['14px', '20px'],
        lg: ['16px', '24px'],
        xl: ['20px', '28px'],
        metric: ['28px', '32px'],
        display: ['36px', '44px']
      },
      // Everything is square (DESIGN.md §3). Only rounded-full stays, for the
      // allowed exceptions (avatars, radios, switches, spinners, live dot).
      borderRadius: {
        none: '0', DEFAULT: '0', sm: '0', md: '0', lg: '0', xl: '0', '2xl': '0', '3xl': '0',
        full: '9999px'
      },
      boxShadow: {
        float: 'var(--shadow-float)'
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
        'emphasized-decelerate': 'cubic-bezier(0.05, 0.7, 0.1, 1)'
      }
    }
  },
  plugins: []
};
