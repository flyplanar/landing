import type { APIRoute } from 'astro';
import { copy } from '../i18n';

export const GET: APIRoute = ({ site }) => {
  const pages = Object.values(copy);
  const url = (path: string) => new URL(path, site).href;
  const links = pages.map(({ locale, path }) => `<xhtml:link rel="alternate" hreflang="${locale}" href="${url(path)}"/>`).join('');
  const entries = pages.map(({ path }) => `<url><loc>${url(path)}</loc>${links}</url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries}</urlset>\n`);
};
