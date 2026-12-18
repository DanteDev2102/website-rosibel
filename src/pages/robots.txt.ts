import type { APIRoute } from 'astro';
import { url } from '../utils/url';

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://dantedev2102.github.io');
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${new URL(url('/sitemap.xml'), base).href}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
