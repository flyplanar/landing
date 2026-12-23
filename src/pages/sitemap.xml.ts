import type { APIRoute } from 'astro';
import { address, copy, PAGES } from '../i18n';

export const GET: APIRoute = ({ site }) => {
  const languages = Object.values(copy).map(({ locale }) => locale);
  const entries = [undefined, ...PAGES].flatMap((page) => {
    const url = (locale: (typeof languages)[number]) => new URL(address(locale, page), site).href;
    const links = languages.map((locale) => `<xhtml:link rel="alternate" hreflang="${locale}" href="${url(locale)}"/>`).join('');
    return languages.map((locale) => `<url><loc>${url(locale)}</loc>${links}</url>`);
  }).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries}</urlset>\n`);
};
