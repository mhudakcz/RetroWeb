import type { APIRoute } from 'astro';
import { allGames } from '../lib/data';
import { hraMaObsah } from '../lib/indexace';
import { JAZYKY_SITEMAP, WEB, urlset } from '../lib/sitemap';

/**
 * Sitemapa detailu her — zbytek webu mimo prioritni sitemapu.
 *
 * Proc vlastni endpoint a ne @astrojs/sitemap: integrace si jazykove varianty
 * slucuje sama a pri zapnutem `i18n` z vystupu anglicke a nemecke adresy
 * zmizely uplne, prestoze je filtr propoustel. Overit to slo az po
 * pětačtyřicetiminutovem buildu, takze se sitemapy radeji generuji tady, kde
 * je videt presne, co z nich leze.
 *
 * Hry oznacene jako must-play jsou krome toho v prioritni sitemape. Tomu se
 * tady nebrani — adresa smi byt ve vic sitemapach a Googlu to nevadi.
 *
 * Hry bez vlastniho textu se vynechavaji: maji `noindex, follow`
 * (src/lib/indexace.ts), takze v sitemape nemaji co delat. K 1. 1. 2027 je
 * to 140 her. Jakmile hra dostane clanek, objevi se tu sama.
 */

export const GET: APIRoute = () =>
  urlset(
    allGames
      .filter(hraMaObsah)
      .flatMap((g) => JAZYKY_SITEMAP.map((j) => `${j}/hry/${g.slug}/`)),
  );

export const prerender = true;
export { WEB };
