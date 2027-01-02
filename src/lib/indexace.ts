/**
 * Co se smí dostat do indexu vyhledávačů.
 *
 * Proč vůbec: AdSense web 23. 12. 2026 zamítl s odůvodněním „obsah nízké
 * hodnoty“. Hodnotitel i vyhledávač posuzují web jako celek, takže stránka,
 * na které není nic než název, pár metadat a zástupná věta, stahuje dolů
 * i ty hotové. K 1. 1. 2027 takových stránek bylo 140 u her a 491 u studií.
 *
 * Řešení je `noindex, follow` — stránka z indexu zmizí, ale odkazy z ní dál
 * předávají hodnotu na hotové hry, a návštěvník se na ni přes navigaci
 * normálně dostane.
 *
 * **Odvozuje se to z dat, ne ze seznamu slugů.** Jakmile hra nebo studio
 * dostane článek, stránka se začne indexovat sama od sebe a objeví se
 * v sitemapě — nikdo nemusí nic odškrtávat.
 */

/** Má stránka hry vlastní text? Bez něj se vypisuje jen zástupná věta
 *  („U téhle hry zatím nemáme delší komentář…“, `noDetail` v GameDetail.astro),
 *  a to je přesně ta stránka, která do indexu nepatří.
 *
 *  Na `article` i `detail` se ptáme proto, že GameDetail.astro vypisuje
 *  v tomhle pořadí obojí; zástupná věta přijde na řadu, až když chybí oba. */
export const hraMaObsah = (g: { article: string | null; detail: string | null }): boolean =>
  !!(g.article || g.detail);

/** Má stránka studia vlastní medailonek? Bez něj je to jen výpis her
 *  s úvodními větami, které stejně stojí na stránkách těch her. */
export const studioMaObsah = (s: { article: string | null }): boolean => !!s.article;
