import { createHash } from 'node:crypto';
import { defineConfig, fontProviders } from 'astro/config';
import serviceWorker from './integrations/service-worker.ts';
import { LOST } from './src/scripts/lost.ts';

export default defineConfig({
  site: 'https://flyplanar.app',
  trailingSlash: 'always',
  // Astro 7 drops the space between two inline elements written on separate lines; this keeps it.
  compressHTML: true,
  i18n: { locales: ['fr', 'en'], defaultLocale: 'fr', routing: { prefixDefaultLocale: false } },
  devToolbar: { enabled: false },
  // The site has no code samples, and their colours would need inline styles.
  markdown: { syntaxHighlight: false },
  integrations: [serviceWorker()],
  // The oldest browsers that get the styles as they are written; without this, the build uses a newer syntax.
  vite: { build: { cssTarget: ['safari16', 'ios16', 'chrome111', 'firefox114'] } },
  // Written in each page with the fingerprints of its scripts and styles. Not active in development.
  security: {
    csp: {
      directives: ["default-src 'self'", "connect-src 'self' https://cloudflareinsights.com", "media-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'none'"],
      scriptDirective: {
        // Cloudflare adds a script of its own.
        resources: ["'self'", 'https://static.cloudflareinsights.com'],
        hashes: [`sha256-${createHash('sha256').update(LOST).digest('base64')}`],
      },
    },
  },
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
