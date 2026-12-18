import type { APIRoute } from 'astro';
import { url } from '../utils/url';

// Rutas públicas del sitio. Agrega aquí las páginas nuevas.
const routes = ['/', '/conoceme/', '/servicios/', '/contacto/'];

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://dantedev2102.github.io');
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = routes
    .map((r) => `  <url>\n    <loc>${new URL(url(r), base).href}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${r === '/' ? '1.0' : '0.8'}</priority>\n  </url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
