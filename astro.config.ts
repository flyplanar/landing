import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  site: 'https://flyplanar.app',
  trailingSlash: 'always',
  // Astro 7 drops the space between two inline elements written on separate lines; this keeps it.
  compressHTML: true,
  i18n: { locales: ['fr', 'en'], defaultLocale: 'fr', routing: { prefixDefaultLocale: false } },
  devToolbar: { enabled: false },
  fonts: [
    {
      provider: fontProviders.local(), name: 'Planar Display', cssVariable: '--font-display', fallbacks: ['ui-rounded', 'system-ui', 'sans-serif'],
      options: { variants: [{ weight: 700, style: 'normal', src: ['./src/assets/fonts/display.woff2'] }] },
    },
    {
      provider: fontProviders.local(), name: 'Planar Text', cssVariable: '--font-text', fallbacks: ['ui-rounded', 'system-ui', 'sans-serif'],
      options: { variants: [{ weight: '400 700', style: 'normal', src: ['./src/assets/fonts/text.woff2'] }] },
    },
    {
      provider: fontProviders.local(), name: 'B612', cssVariable: '--font-data', fallbacks: ['ui-sans-serif', 'sans-serif'],
      options: {
        variants: [
          { weight: 400, style: 'normal', src: ['./src/assets/fonts/data.woff2'] },
          { weight: 700, style: 'normal', src: ['./src/assets/fonts/data-bold.woff2'] },
        ],
      },
    },
  ],
});
