/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Atkinson Hyperlegible Next"', '"Atkinson Hyperlegible"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Atkinson Hyperlegible Next"', 'system-ui', 'sans-serif'],
      },
      // Paleta cruda (referencia). Los tokens semánticos cambian con la clase `dark` (ver index.css).
      colors: {
        carbon: { 950: '#12100f', 900: '#171514', 800: '#211e1c', 700: '#2c2825', 600: '#38332f', 500: '#5a534d' },
        arena: { 50: '#faf8f3', 100: '#f3efe6', 200: '#e9e3d6', 300: '#d9d1c0', 400: '#b9ae98', 500: '#8a8070' },
        brasa: { 300: '#f08b78', 400: '#e5533d', 500: '#c63a27', 600: '#a92d1d', 700: '#862117' },
        // Semánticos
        bg: v('bg'),
        surface: v('surface'),
        raised: v('raised'),
        line: v('line'),
        ink: v('ink'),
        mute: v('mute'),
        ember: v('ember'),
        'ember-ink': v('ember-ink'),
        'ember-soft': v('ember-soft'),
        ok: v('ok'),
        'ok-soft': v('ok-soft'),
        warn: v('warn'),
        'warn-soft': v('warn-soft'),
      },
      borderRadius: { card: '14px' },
      boxShadow: { lift: '0 1px 0 rgb(var(--line) / 0.6), 0 8px 24px -12px rgb(0 0 0 / 0.25)' },
    },
  },
  plugins: [],
}
