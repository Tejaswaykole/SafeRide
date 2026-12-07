/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        sr: {
          bg: '#cfe0e3',
          bgSoft: '#d8e7ea',
          bgDeep: '#c2d7db',
          navy: '#062f3d',
          panel: '#e2eff0',
          border: '#b9d3d7',
          text: '#123744',
          muted: '#55737c',
          teal: '#087d80',
          safe: '#16865f',
          warning: '#a66a12',
          critical: '#b94343',
        },
      },
      boxShadow: {
        'sr-card': '0 10px 30px -12px rgba(6, 47, 61, 0.14)',
        'sr-elevated': '0 22px 50px -18px rgba(6, 47, 61, 0.22)',
      },
    },
  },
  plugins: [],
};
