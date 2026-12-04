/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // ITBA blue. 300 is the readable blue on the dark (night) palette.
        primary: {
          DEFAULT: '#00558A',
          50:  '#E8F1F8',
          100: '#D6E6F2',
          200: '#A9CBE4',
          300: '#7DB8E3',
          400: '#2F7FB8',
          500: '#00558A',
          600: '#004A79',
          700: '#003D64',
          800: '#0E2A44',
          900: '#0A1F33',
        },
        // A lighter sky blue: the site is monochrome ITBA blue (no amber).
        accent: {
          DEFAULT: '#3E97D1',
          50:  '#EAF4FB',
          100: '#D2E8F7',
          200: '#A6D0EE',
          300: '#7DB8E3',
          400: '#3E97D1',
          500: '#1F7DB8',
          600: '#17679A',
          700: '#12527B',
          800: '#0D3D5C',
          900: '#0A2C43',
        },
        surface: '#F3F5F8',
        ink: {
          primary:   '#14202E',
          secondary: '#4A5868',
        },
        border: '#D3DCE6',
        // Dark-mode palette (used via dark: variants). Values match the
        // html.dark base styles in src/index.css.
        night: {
          bg:      '#0A1522', // page background
          raised:  '#0E1B2A', // alternate section background
          surface: '#12202F', // cards, inputs, menus, modals
          border:  '#24364A',
          muted:   '#9DAEC0', // secondary text
          text:    '#E8EEF5', // primary text
          navy:    '#0E2A44', // deep brand navy (hero bg, text on primary-300)
        },
        // Scheduler calendar grid: one solid color per subject (white text on all).
        subject_color_1:  '#00558A',
        subject_color_2:  '#6D28D9',
        subject_color_3:  '#047857',
        subject_color_4:  '#A16207',
        subject_color_5:  '#BE185D',
        subject_color_6:  '#0E7490',
        subject_color_7:  '#4338CA',
        subject_color_8:  '#4D7C0F',
        subject_color_9:  '#A21CAF',
        subject_color_10: '#C2410C',
        'card-bg': 'var(--card-bg)',
        'page-bg': 'var(--page-bg)',
      },
      fontFamily: {
        display: ['"DM Sans"', 'system-ui', 'sans-serif'],
        logo:    ['"Archivo Black"', '"DM Sans"', 'system-ui', 'sans-serif'],
        body:    ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono:    ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'body-sm': ['0.875rem', { lineHeight: '1.7' }],
        'body':    ['1rem',     { lineHeight: '1.7' }],
        'body-lg': ['1.125rem', { lineHeight: '1.7' }],
        'label':   ['0.75rem',  { lineHeight: '1.4', letterSpacing: '0.06em' }],
        'h5': ['1.25rem',  { lineHeight: '1.3', fontWeight: '700' }],
        'h4': ['1.5rem',   { lineHeight: '1.25', fontWeight: '700', letterSpacing: '-0.015em' }],
        'h3': ['1.875rem', { lineHeight: '1.2',  fontWeight: '700', letterSpacing: '-0.02em' }],
        'h2': ['2.5rem',   { lineHeight: '1.15', fontWeight: '800', letterSpacing: '-0.03em' }],
        'h1': ['3rem',     { lineHeight: '1.12',  fontWeight: '800', letterSpacing: '-0.035em' }],
        'display': ['3.5rem', { lineHeight: '1.1', fontWeight: '800', letterSpacing: '-0.04em' }],
      },
      maxWidth: {
        content: '1120px',
      },
      spacing: {
        section:          '5rem',
        'section-mobile': '3rem',
      },
      boxShadow: {
        card:         '0 1px 3px rgba(0,85,138,0.06), 0 4px 16px rgba(0,85,138,0.06)',
        'card-hover': '0 4px 12px rgba(0,85,138,0.10), 0 12px 32px rgba(0,85,138,0.12)',
      },
      borderRadius: {
        xs: '0.5rem',
        card: '1rem',
      },
      keyframes: {
        shimmer: {
          '0%':   { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        'fade-in': {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          '0%':   { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%':   { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
      animation: {
        shimmer:    'shimmer 1.4s infinite linear',
        'fade-in':  'fade-in 0.3s ease-out both',
        'slide-up': 'slide-up 0.4s ease-out both',
        'slide-in': 'slide-in 0.25s ease-out both',
      },
    },
  },
  plugins: [],
}
