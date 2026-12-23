import type { Copy, Locale } from './copy.ts';
import { en } from './en.ts';
import { fr } from './fr.ts';

export type { Copy, Destination, Locale, SectionId } from './copy.ts';

const NARROW = '\u202f';
const WIDE = '\u00a0';

/** Spaces that must not break: French punctuation, thousands, and a number with its unit. */
export function french(text: string): string {
  return text
    .replace(/ ([;!?»])/g, `${NARROW}$1`)
    .replace(/ :/g, `${WIDE}:`)
    .replace(/« /g, `«${NARROW}`)
    .replace(/(\d) (\d{3})\b/g, `$1${NARROW}$2`)
    .replace(/(\d|\}) (km|Mo|ft|kt|%|°C|nanosecondes)/g, `$1${WIDE}$2`);
}

const english = (text: string) => text.replace(/(\d|\}) (km|MB|ft|kt|nanoseconds)\b/g, `$1${WIDE}$2`);

function everywhere<T>(value: T, change: (text: string) => string): T {
  if (typeof value === 'string') return change(value) as T;
  if (Array.isArray(value)) return value.map((item) => everywhere(item, change)) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, everywhere(item, change)])) as T;
  return value;
}

export const copy: Readonly<Record<Locale, Copy>> = { fr: everywhere(fr, french), en: everywhere(en, english) };

/** The pages to read, besides the flight itself. */
export type Page = 'privacy' | 'support';
export const PAGES: readonly Page[] = ['privacy', 'support'];

/** Where a page is, in a language. */
export const address = (locale: Locale, page?: Page): string => copy[locale].path + (page ? `${page}/` : '');

/** Replaces {name} in a sentence. */
export const fill = (text: string, values: Readonly<Record<string, string>>): string => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
