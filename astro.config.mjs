import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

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
  integrations: [
    sitemap({
      // osobni stranky do sitemap nepatri — pro nepřihlaseneho jsou prazdne
      // Osobni stranky do sitemapy nepatri — pro neprihlaseneho jsou prazdne.
      // Stranka hledani taky ne: bez parametru je prazdna a s parametrem by
      // slo o nekonecne mnoho adres.
      filter: (stranka) => {
        const cesta = stranka.replace('https://retrowebcz.netlify.app', '') || '/';
        // Osobni stranky a hledani do sitemapy nepatri (viz vyse).
        if (/\/(prihlaseni|muj-seznam|admin|hledani)\/?$/.test(cesta)) return false;
        // Francouzstina ven. Z exportu indexovanych stranek k 8. 11. 2026:
        // anglicky 85, nemecky 43, cesky 44, francouzsky 0. Zbyle tri jazyky
        // tedy v sitemape zustavaji — puvodne tu byly vyrazeny vsechny, ale
        // ukazalo se, ze tri ctvrtiny vseho, co Google zaindexoval, jsou prave
        // anglicke a nemecke stranky. Francouzstina zatim neukazala nic, takze
        // za ni nema smysl platit ctvrtinou fronty. Z webu nemizi a hreflang
        // na strankach zustava.
        if (cesta.startsWith('/fr/')) return false;
        // Kostra webu ma vlastni, malou sitemapu, at jde v Search Console
        // poznat, jestli se chyta aspon ta. Tady uz se neopakuje.
        // Plati pro vsechny jazyky, proto ta volitelna predpona.
        const bezJazyka = cesta.replace(/^\/(en|de)(?=\/)/, '') || '/';
        if (bezJazyka === '/') return false;
        if (/^\/(platformy|zanry|serie|studia|hardware|magazin)(\/|$)/.test(bezJazyka)) return false;
        if (/^\/(o-projektu|kontakt|podporit|zmeny)\/$/.test(bezJazyka)) return false;
        if (bezJazyka === '/hry/') return false;
        return true;
      },
      // Mensi soubory kvuli prehledu v Search Console: u jedine sitemapy
      // s 28 tisici adresami je videt jen souhrn, ne ktera cast webu vazne.
      entryLimit: 5000,
      i18n: {
        defaultLocale: 'cs',
        locales: { cs: 'cs', en: 'en', de: 'de', fr: 'fr' },
      },
    }),
  ],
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
