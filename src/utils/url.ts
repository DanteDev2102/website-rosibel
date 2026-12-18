/** Antepone el `base` de Astro (p. ej. /website-rosibel en GitHub Pages) a una ruta absoluta. */
export const url = (path: string): string => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
