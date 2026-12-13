import zanryRaw from '../data/zanry.json';
import zanryTextRaw from '../data/zanry_text.json';
import slovnikRaw from '../data/zanry_slovnik.json';
import mapaRaw from '../data/zanry_mapa.json';
import { localeData, normGameName, type Game, type Platform } from './data';
import { DEFAULT_LOCALE } from './i18n';
import type { Locale } from './i18n';

/**
 * Zanrove rozcestniky — "co si zahrat" po zanrech, obdoba stranek platforem.
 *
 * Zanr se nepocita ze stejnych kategorii jako filtr ve vypisu her (GENRE_CATS).
 * Ten ma sirsi kose, aby se filtrem dalo projit cely katalog; rozcestnik chce
 * naopak uzkou definici, aby na strance FPS nebyly 2D shmupy a na strance
 * simulatoru fotbalove manazery.
 *
 * Hry se radi do epoch, aby stranka ukazala vyvoj zanru od prvnich titulu
 * po dnesek — kvuli tomu rozcestniky vznikly.
 */

export type EraKlic = 'pocatky' | 'osmibit' | 'trirozmer' | 'hd' | 'dnes';

/** Hranice epoch. Posledni je otevrena. */
export const ERY: { klic: EraKlic; od: number; do: number }[] = [
  { klic: 'pocatky', od: 0, do: 1985 },
  { klic: 'osmibit', od: 1986, do: 1994 },
  { klic: 'trirozmer', od: 1995, do: 2004 },
  { klic: 'hd', od: 2005, do: 2014 },
  { klic: 'dnes', od: 2015, do: 9999 },
];

type Definice = {
  slug: string;
  name: Record<string, string>;
  kratce?: Record<string, string>;
  match: string;
  exclude: string;
};

const definice = zanryRaw as Definice[];
const slovnik = slovnikRaw as { slug: string; name: Record<string, string> }[];
const texty = zanryTextRaw as Record<
  string,
  { intro?: Record<string, string>; ery?: Record<string, Record<string, string>> }
>;

export type HraVZanru = Game & {
  /** zastupci (nejstarsimu vydani) patrici platforma */
  platform: Platform;
  /** vsechny platformy, na kterych titul vysel — viz naTituly nize */
  platformy?: Platform[];
  rok: number | null;
};

export type Epocha = {
  klic: EraKlic;
  /** vsechny hry epochy, serazene od nejnovejsi */
  hry: HraVZanru[];
  /** komentar k epose v danem jazyce, kdyz uz je napsany */
  text: string | null;
};

export type Zanr = {
  slug: string;
  name: string;
  /** kratky nazev do dlazdic a drobeckove navigace (FPS misto celeho nazvu) */
  kratce: string;
  intro: string | null;
  pocet: number;
  epochy: Epocha[];
  /** par titulu na dlazdici v rozcestniku */
  ukazka: HraVZanru[];
};

const rok = (g: Game): number | null => {
  const m = /\d{4}/.exec(String(g.year ?? ''));
  return m ? Number(m[0]) : null;
};

/**
 * Nazev zanru hry v danem jazyce.
 *
 * Pole `genre` u hry je volny text — 1639 ruznych zapisu na 7690 her, z toho
 * skoro tisic pouzitych jen jednou. Byl navic cesky, takze na anglicke,
 * nemecke a francouzske strance svitila "Plošinovka".
 *
 * Mapa (zanry_mapa.json, vyrobena tools/zanry_mapa.py) prevadi zapis na slug
 * ze slovniku, ktery ma jmeno ve vsech ctyrech jazycich. Pokryti je 99,9 %;
 * zbytek SCHVALNE propadne na puvodni retezec, aby dira v mape nikdy
 * neznamenala prazdny stitek.
 *
 * Surovy zapis zustava v datech — meni se jen to, co se zobrazuje. Filtr ve
 * vypisu her (GENRE_CATS) i rozcestniky na /zanry maji vlastni parovani a
 * tahle funkce se jich netyka.
 */
export function zanrNazev(locale: Locale, genre: string | null | undefined): string {
  const text = (genre ?? '').trim();
  if (!text) return '';
  const slug = (mapaRaw as Record<string, string>)[text];
  if (!slug) return text;
  const polozka = slovnik.find((z) => z.slug === slug);
  return polozka?.name[locale] || polozka?.name[DEFAULT_LOCALE] || text;
}

/**
 * Zanr hry se porovnava bez diakritiky.
 *
 * Podklady ji nepisou dusledne — vedle "Závodní" je v katalogu "Zavodni"
 * a vedle "Plošinovka" i "Plosinovka". Dokud se porovnavalo primo, propadalo
 * tim 106 her, nejvic zavodnich. Vzory v zanry.json jsou proto psane bez
 * diakritiky a skladaji se obe strany.
 */
const slozit = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

/** Hra se da na rozcestnik jen kdyz ma obal — dlazdice bez obrazku vypada jako chyba. */
const maObal = (g: Game) => Boolean(g.image);

/**
 * Z vydani udela tituly.
 *
 * Katalog vede kazde vydani zvlast, takze Prince of Persia je v nem dvanactkrat
 * a Doom desetkrat. Rozcestnik je ale o zanru, ne o vydanich: bez slouceni
 * vypadala stranka vytapetovana jednou hrou a dvanact dlazdic jedne epochy
 * padlo na par titulu. Slucuje se podle normalizovaneho nazvu, stejne jako
 * u "tehoz titulu jinde" na strance hry.
 *
 * Zastupce je NEJSTARSI vydani — to je skutecny debut titulu a podle nej patri
 * do epochy. Driv se tentyz titul objevil v kazde epose, do ktere spadl nektery
 * z jeho portu. Obal se bere z nejstarsiho vydani, ktere nejaky ma.
 */
function naTituly(vydani: HraVZanru[]): HraVZanru[] {
  const skupiny = new Map<string, HraVZanru[]>();
  for (const g of vydani) {
    const k = normGameName(g.name) || g.slug;
    const s = skupiny.get(k);
    if (s) s.push(g);
    else skupiny.set(k, [g]);
  }

  const out: HraVZanru[] = [];
  for (const s of skupiny.values()) {
    // bez roku az nakonec, at nezastini skutecny debut
    s.sort((a, b) => (a.rok ?? 9999) - (b.rok ?? 9999));
    const prvni = s[0];
    const sObalem = s.find(maObal);
    const platformy = [...new Map(s.map((g) => [g.platform.slug, g.platform])).values()];
    out.push({
      ...prvni,
      image: prvni.image || sObalem?.image || null,
      gallery: prvni.image ? prvni.gallery : (sObalem?.gallery ?? prvni.gallery),
      platformy,
    });
  }
  return out;
}

const cache = new Map<string, Zanr[]>();

export function zanry(locale: Locale = DEFAULT_LOCALE): Zanr[] {
  const hotovo = cache.get(locale);
  if (hotovo) return hotovo;

  const { allGames } = localeData(locale);
  const out: Zanr[] = definice.map((def) => {
    const rx = new RegExp(def.match, 'i');
    const ex = def.exclude ? new RegExp(def.exclude, 'i') : null;

    const vydani = allGames
      .filter((g) => {
        const z = slozit(g.genre ?? '');
        return rx.test(z) && !(ex && ex.test(z));
      })
      .map((g) => ({ ...g, rok: rok(g) }) as HraVZanru);

    const sedi = naTituly(vydani);

    // Od nejnovejsi epochy po nejstarsi: ctenar nejcasteji hleda, co si zahrat
    // ted, a teprve pak se propada do historie zanru.
    const epochy: Epocha[] = ERY.map(({ klic, od, do: az }) => ({
      klic,
      hry: sedi
        .filter((g) => g.rok !== null && g.rok >= od && g.rok <= az)
        .sort((a, b) => (b.rok! - a.rok!) || a.name.localeCompare(b.name)),
      text: texty[def.slug]?.ery?.[klic]?.[locale] ?? null,
    }))
      .filter((e) => e.hry.length > 0)
      .reverse();

    // Na dlazdici ctyri obaly rozprostrene pres celou casovou osu, ne ctyri
    // sousedni epochy — jinak by z rozcestniku nebylo videt, ze zanr saha
    // od retra po dnesek.
    const ukazka: HraVZanru[] = [];
    const kroky = Math.min(4, epochy.length);
    for (let i = 0; i < kroky; i++) {
      const e = epochy[Math.round((i * (epochy.length - 1)) / Math.max(1, kroky - 1))];
      const s = e?.hry.find((g) => maObal(g) && !ukazka.includes(g));
      if (s) ukazka.push(s);
    }

    return {
      slug: def.slug,
      name: def.name[locale] ?? def.name[DEFAULT_LOCALE],
      kratce: def.kratce?.[locale] ?? def.name[locale] ?? def.name[DEFAULT_LOCALE],
      intro: texty[def.slug]?.intro?.[locale] ?? null,
      pocet: sedi.length,
      epochy,
      ukazka: ukazka.slice(0, 4),
    };
  });

  cache.set(locale, out);
  return out;
}

export function getZanr(slug: string, locale: Locale = DEFAULT_LOCALE): Zanr | undefined {
  return zanry(locale).find((z) => z.slug === slug);
}

export const zanrSlugy = definice.map((d) => d.slug);
