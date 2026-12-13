import type { APIRoute } from 'astro';
import { localeData, genreCats, alphaLetter } from '../../lib/data';
import { zanrNazev } from '../../lib/zanry';
import { LOCALES, DEFAULT_LOCALE } from '../../lib/i18n';
import type { Locale } from '../../lib/i18n';

/**
 * Index vypisu her pro stranku /hry.
 *
 * Stranka drive vykreslila vsech 7499 karet rovnou do HTML. Vyslo z toho 9 MB
 * a zhruba 75 tisic uzlu DOM, coz na telefonu znamenalo nekolik vterin bileho
 * okna — samotny prenos byl pritom po gzipu jen 817 kB, takze to nedrzela
 * linka, ale skladani stranky.
 *
 * Nove ma HTML jen prvni obrazovku karet a zbytek si stranka dokresluje z
 * tohoto indexu. Index se stahuje az po vykresleni, takze prvni zobrazeni na
 * nem neceka.
 *
 * Klice jsou jednopismenne zamerne: pri 7499 polozkach usetri plny nazev pole
 * pres 200 kB. Vyznam je popsany u typu Radek nize a stejna zkratka se pouziva
 * i ve skriptu v GamesIndex.astro.
 */

type Radek = {
  /** nazev, jak se zobrazi (muze obsahovat markdown kurzivu) */
  n: string;
  /** nazev slozeny na hledani — bez diakritiky a interpunkce */
  f: string;
  /** slug hry (URL si klient slozi podle jazyka sam) */
  s: string;
  /** slug platformy */
  p: string;
  /** zanr, jak se tiskne na karte */
  g: string;
  /** delka hrani (kratka/stredni/dlouha), uz prelozena */
  d: string;
  /** priznaky (homebrew, mustplay, ...) */
  l: string[];
  /** kategorie zanru pro filtr */
  c: string[];
  /** uvodni veta na kartu */
  b: string;
  /** cesta k obalu bez spolecneho prefixu /images/games/ */
  i: string;
  /** pismeno pro abecedni filtr */
  a: string;
  /** 1 = da se hrat ve vic lidech */
  m: 0 | 1;
  /** 1 = ma vlastni komentar */
  t: 0 | 1;
};

const OBRAZKY = '/images/games/';

const fold = (s: string): string =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

/** Markdown znacky z nazvu pryc — do hledani i do alt textu patri holy nazev. */
const holy = (s: string) => s.replace(/[*_`]/g, '');

export function getStaticPaths() {
  return LOCALES.map((l) => ({ params: { lang: l } }));
}

export const GET: APIRoute = ({ params }) => {
  const lang = String(params.lang || '');
  const locale = (LOCALES as readonly string[]).includes(lang)
    ? (lang as Locale)
    : DEFAULT_LOCALE;
  const { allGames } = localeData(locale);

  const rows: Radek[] = allGames.map((g) => {
    // Stejne jako na karte: teaser, jinak useknuty clanek.
    let blurb = g.teaser || '';
    if (!blurb) {
      const plain = holy(g.article ?? g.detail ?? '');
      blurb = plain.length > 150 ? plain.slice(0, 150).trimEnd() + '…' : plain;
    }
    return {
      n: g.name,
      f: fold(holy(g.name)),
      s: g.slug,
      p: g.platform.slug,
      g: zanrNazev(locale, g.genre) || g.genre || '',
      d: g.length || '',
      l: g.flags || [],
      c: genreCats(g.genre),
      b: blurb,
      i: (g.image || '').replace(OBRAZKY, ''),
      a: alphaLetter(g.name),
      m: g.players && g.players !== '1' ? 1 : 0,
      t: g.article || g.detail ? 1 : 0,
    };
  });

  return new Response(JSON.stringify(rows), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
