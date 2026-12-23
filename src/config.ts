/** Everything that changes without touching the page itself. */

/** Paste the links here when the app is out: the page then shows real download buttons. */
export const STORES: { appStore: string | null; testFlight: string | null; googlePlay: string | null } = {
  appStore: null,
  testFlight: null,
  googlePlay: null,
};

export const LINKS = {
  app: 'https://github.com/flyplanar/planar',
  server: 'https://github.com/flyplanar/backend',
  // Each of these pages holds both languages, French first.
  privacy: { fr: 'https://flyplanar.github.io/data/privacy/', en: 'https://flyplanar.github.io/data/privacy/#english' },
  support: { fr: 'https://flyplanar.github.io/data/support/', en: 'https://flyplanar.github.io/data/support/#english' },
  publisher: 'https://metrixmedia.fr',
  email: 'app@metrixmedia.fr',
} as const;
