export type Locale = 'fr' | 'en';

export type SectionId = 'preparer' | 'mode-avion' | 'survol' | 'cockpit' | 'carnet' | 'amis' | 'confiance';

interface Block {
  title: string;
  body: string;
}

/** Every word of the page. Both languages must fill all of it. */
export interface Copy {
  locale: Locale;
  /** Address of this language, and of the other one. */
  path: string;
  other: { path: string; label: string; hreflang: Locale; name: string };
  meta: { title: string; description: string; imageAlt: string };
  skip: string;
  menu: { open: string; close: string; label: string; links: readonly { id: SectionId; label: string }[]; left: string; landed: string; offline: string };
  hero: Block & { blind: string; soon: string; follow: string };
  prepare: Block & { note: string; screen: string };
  weather: Block & { code: string; plain: string; status: string; screen: string };
  airplane: Block & { page: string; saved: string; proof: string; screen: string };
  towns: Block & { list: string; away: string; alps: string };
  cockpit: Block & { screen: string };
  lock: Block & { screen: string };
  arrival: Block;
  logbook: Block & { flight: string; flights: string; laps: string; moon: string; drag: string };
  own: Block & { imports: string; screen: string };
  fun: Block & { screen: string };
  next: Block & { from: string; result: string; places: Readonly<Record<Destination, string>> };
  friends: Block & { screen: string };
  trust: Block & { server: string; app: string; serverLink: string; privacy: string };
  boarding: Block & { appStore: string; testFlight: string; googlePlay: string; openTitle: string; openBody: string };
  footer: { support: string; privacy: string; contact: string; publisher: string; notice: string; captures: string; creditsTitle: string; /** With links, in HTML. */ credits: readonly string[] };
  lost: Block & { back: string };
  /** Around the pages to read, such as the privacy policy. */
  reading: { updated: string; contents: string };
}

export type Destination = 'HND' | 'JFK' | 'KEF' | 'RUN' | 'GRU' | 'CPT' | 'DPS';
