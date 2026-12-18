/** Antepone el `base` de Astro (vacío cuando el sitio vive en la raíz del dominio) a una ruta absoluta. */
export const url = (path: string): string => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
