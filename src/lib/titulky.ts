import { t, DEFAULT_LOCALE } from './i18n';
import type { Locale } from './i18n';
import type { Game, Platform, Series } from './data';

/**
 * Titulky detailnich stranek.
 *
 * Bing v listopadu 2026 oznacil titulek uvodni stranky za prilis kratky —
 * bylo tam hole "RetroWeb", osm znaku. Stejny problem mely i detaily:
 * "Super Mario Bros. · RetroWeb" nerika, o jakou platformu ani o jaky rok
 * jde, prestoze lide hledaji presne takhle ("super mario bros nes").
 *
 * Zalezi na tom vic, nez by se zdalo: z 172 zaindexovanych stranek je 148
 * prave detailu her, takze titulek u nich je to jedine, co Google o strance
 * ve vysledcich ukaze.
 *
 * Cil je 50-60 znaku vcetne znacky, kterou pripoji Base.astro. Nad to si to
 * vyhledavace useknou, takze podstatne patri dopredu.
 */

/** Markdown znacky z nazvu pryc — do titulku patri holy nazev. */
const holy = (s: string) => s.replace(/[*_`]/g, '');

const rok = (g: Game): string | null => {
  const m = /\d{4}/.exec(String(g.year ?? ''));
  return m ? m[0] : null;
};

/** "Super Mario Bros. — NES, 1985" */
export function titulekHry(game: Game, platform: Platform): string {
  const r = rok(game);
  return `${holy(game.name)} — ${platform.short}${r ? `, ${r}` : ''}`;
}

/** "Nintendo NES — historie a nejlepší hry" */
export function titulekPlatformy(platform: Platform, locale: Locale = DEFAULT_LOCALE): string {
  return `${platform.name} — ${t(locale, 'title.platform')}`;
}

/** "Doom — všechny díly série" */
export function titulekSerie(s: Series, locale: Locale = DEFAULT_LOCALE): string {
  return `${s.name} — ${t(locale, 'title.series')}`;
}

/** "RPG — nejlepší hry žánru od počátků po dnešek" */
export function titulekZanru(nazev: string, locale: Locale = DEFAULT_LOCALE): string {
  return `${nazev} — ${t(locale, 'title.genre')}`;
}
