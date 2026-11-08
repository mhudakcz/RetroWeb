import { defineConfig } from 'astro/config';

// Web o retro hraní – statický výstup.
// Nahled na GitHub Pages stavi jen cestinu (ONLY_CS=1). Promenna se sem musi
// dostat pres vite.define: Astro pousti do import.meta.env jen promenne s
// prefixem PUBLIC_ a holy process.env se v modulech pri buildu neprojevi.
const ONLY_CS = process.env.ONLY_CS === '1';

export default defineConfig({
  vite: {
    define: { __ONLY_CS__: JSON.stringify(ONLY_CS) },
  },
  site: 'https://retrowebcz.netlify.app',
  // Sitemapy si web generuje sam, viz src/lib/sitemap.ts. @astrojs/sitemap
  // pri zapnutem `i18n` slucoval jazykove varianty po svem a z vystupu mu
  // vypadly anglicke a nemecke adresy, prestoze je filtr propoustel — a
  // poznat to slo az z hotoveho buildu.
  integrations: [],
  i18n: {
    defaultLocale: 'cs',
    locales: ['cs', 'en', 'de', 'fr'],
    routing: {
      prefixDefaultLocale: false, // čeština na /, angličtina /en/, němčina /de/, francouzština /fr/
    },
  },
  build: {
    format: 'directory',
  },
});
