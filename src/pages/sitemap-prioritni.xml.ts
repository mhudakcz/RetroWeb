import type { APIRoute } from 'astro';
import { platforms, series, studios, allGames, magazineIssues } from '../lib/data';
import { hardware } from '../data/hardware';
import { zanry } from '../lib/zanry';
import { JAZYKY_SITEMAP, urlset } from '../lib/sitemap';

/**
 * Prioritni sitemapa — rozcestniky a nejlepsi hry, cesky, anglicky a nemecky.
 *
 * Proc vubec: Search Console k 24. 10. 2026 hlasila 32 381 adres ve stavu
 * "Objeveno – momentálně neindexováno", tedy adres, ktere Google zna, ale
 * vubec je nestahl. Indexovanych bylo 172. Neni to o obsahu — Google ho
 * neprecetl; dosel mu na novy web bez zpetnych odkazu crawl budget a my jsme
 * mu pritom predlozili 33 652 adres najednou.
 *
 * Jedina paka, kterou mame v ruce, je kolik adres mu dame. Sitemapa se proto
 * deli na dve:
 *   1. tahle — kostra webu a tituly, na kterych zalezi (~1 900 adres)
 *   2. hlavni z @astrojs/sitemap — zbytek cestiny, bez techto adres
 * V Search Console pak jde videt, ktera skupina se chytá, a podle toho se da
 * rozhodovat dal.
 *
 * Jazyky: puvodne tu byla jen cestina, protoze mutace vypadaly jako reditko
 * fronty. Export indexovanych stranek k 8. 11. 2026 to vyvratil — z 172
 * zaindexovanych bylo 85 anglickych, 43 nemeckych, 44 ceskych a 0
 * francouzskych. Anglictina a nemcina se tedy vratily, francouzstina zustava
 * venku, dokud neukaze vysledek. Z webu nemizi a hreflang na strankach
 * zustava, jen za ni neplatime ctvrtinou fronty.
 *
 * Seznam adres drzi PRIORITNI nize a stejny seznam cte i filtr v
 * astro.config.mjs, aby se adresy neopakovaly v obou sitemapach.
 */



/** Vsechny adresy prioritni sitemapy ve vsech jazycich sitemapy. */
export function prioritniAdresy(): string[] {
  const a: string[] = ['/'];

  const pridej = (zaklad: string, slugy: string[]) => {
    a.push(`/${zaklad}/`);
    for (const s of slugy) a.push(`/${zaklad}/${s}/`);
  };

  pridej('platformy', platforms.map((p) => p.slug));
  pridej('zanry', zanry('cs').map((z) => z.slug));
  pridej('serie', series.map((s) => s.slug));
  pridej('studia', studios.map((s) => s.slug));
  pridej('hardware', hardware.map((h) => h.slug));
  pridej('magazin', magazineIssues.map((v) => v.id));

  // Vypis her a tituly, ktere web sam oznacuje za to nejlepsi.
  a.push('/hry/');
  for (const g of allGames) {
    if (g.flags.includes('mustplay')) a.push(`/hry/${g.slug}/`);
  }

  for (const s of ['o-projektu', 'kontakt', 'podporit', 'zmeny']) a.push(`/${s}/`);

  // Tytez adresy anglicky a nemecky. Export indexovanych stranek k 8. 11. 2026
  // ukazal, ze z 172 zaindexovanych je 85 anglickych a 43 nemeckych, zatimco
  // francouzskych nula — a kostra webu (vcetne homepage) neni v indexu v
  // zadnem jazyce. Nema tedy smysl tlacit jen ceskou verzi.
  return [...new Set(a.flatMap((u) => JAZYKY_SITEMAP.map((j) => `${j}${u}`)))];
}

export const GET: APIRoute = () => urlset(prioritniAdresy());
