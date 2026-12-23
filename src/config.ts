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
  site: 'https://github.com/flyplanar/landing',
  privacy: 'https://flyplanar.github.io/data/privacy/',
  support: 'https://flyplanar.github.io/data/support/',
  publisher: 'https://metrixmedia.fr',
  email: 'app@metrixmedia.fr',
} as const;
