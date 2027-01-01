# Stav webu

Živý popis toho, kde RetroWeb je. **Udržuj ho aktuální** — pravidla v `AGENTS.md`.
Historické zápisy (`DALSI-KROKY.md`, `FRONTA.md`) sem nepatří a jsou zastaralé.

Poslední aktualizace: **1. 1. 2027**

---

## Co je nasazené

`main` = `5f6f392`, a to je i to, co běží na <https://retroweb.eu>. Ověřeno
1. 1. 2027: 7 690 her, 77 platforem; obrázků bylo 7 420 k 22. 12. 2026.

| oblast | stav |
|---|---|
| katalog | 7 690 her ve 4 jazycích (CZ, EN, DE, FR) |
| překlady | hry, platformy, studia i hardware kompletní |
| žánry | 99,9 % se zobrazuje v jazyce stránky |
| významná DLC | u 197 her celkem 355 rozšíření, ve všech 4 jazycích — nasazeno 23. 12. 2026 |
| souhlas s cookies | živý, Consent Mode v2, výchozí `denied` — ověřeno: před souhlasem 0 cookies. Lištu obsluhuje vlastní kód, **certifikovaná CMP na webu není** |
| sitemapy | `sitemap-index.xml`, `-hry`, `-prioritni` — všechny 200. `/sitemap.xml` je 404 **správně**, robots.txt ukazuje na index |

**Záznam v changelogu k DLC z 23. 12. 2026 chybí** (`PRAVIDLA-HER.md` bod 13).
Doplnit ho má ta relace, která bude nasazovat další dávku DLC — ideálně jedním
záznamem za obě dávky.

## Co je rozdělané a NENÍ nasazené

Před sloučením jakékoli větve viz pravidlo o rebase v `AGENTS.md`.

| větev | z | obsah |
|---|---|---|
| `cursor/adsense-technicke-opravy` | 1. 1. 2027 | technické body z rozboru AdSense: sitemapy, 301 na staré slugy, `noindex, follow`, překlady názvů platforem, CMP, „O projektu“. Staví na aktuálním main. Viz níž. |
| `cursor/contact-form-games-f061` | — | pět her z kontaktního formuláře, PR #8 |
| `cursor/aliexpress-gog-affiliate-203f` | 22. 12. | partnerské odkazy AliExpress + GOG, 2 078 ověřených odkazů na GOG u PC her. Staví na aktuálním main. |
| `cursor/supabase-keepalive-e169` | 15. 12. | ping Supabase každé 3 dny. Staví na aktuálním main. |
| `cursor/ga4-bot-filter-d5e5` | 8. 12. | GA4 jen pro živé návštěvy. **Desítky commitů pozadu — sloučit jen po přepsání, odstranilo by souhlas.** |

**AliExpress Portals je schválený** — klíč `_c37sKqr0` je v `src/data/affiliate.ts`.
**GOG přes Adtraction ještě ne**, `GOG_CHANNEL_ID` je prázdné; dokud je prázdné,
odkazy vedou na obyčejnou stránku produktu a provize z nich neplyne.

## Na co narazit

**AdSense web 23. 12. 2026 zamítl — kvůli obsahu nízké hodnoty**, ne kvůli CMP.
Reklamy se proto neplní a `ins.adsbygoogle` se vrací jako `unfilled`; to je
důsledek zamítnutí, ne samostatná závada. Dřív tu stálo, že na vině je
nejspíš chybějící certifikovaná CMP — **to je špatně**. CMP je samostatný
problém, který by se projevil až po schválení (bez ní by Google omezil
reklamy návštěvníkům z EHP). Přesný důvod zamítnutí je v účtu AdSense na
stránce *Weby*; rozbor s doporučeními má Michal.

**Obsah, který zamítnutí způsobil (ověřeno 1. 1. 2027):** 140 her nemá článek
(42 z nich ani úvodní větu), nejvíc na pc-9x (36), pc-modern (22), mobil (11)
a pc-dos (8); 491 z 556 studií nemá medailonek (`src/data/studio_articles/`
má 65 souborů). Obojí je ve větvi `cursor/adsense-technicke-opravy` dané na
`noindex, follow` a vyřazené ze sitemap, **ale to je jen zástavka** — hodnotu
webu zvedne až dopsání textů. Jakmile hra nebo studio článek dostane, stránka
se začne indexovat sama (odvozuje se to z dat, `src/lib/indexace.ts`).

**Cloudflare není vidět z gitu.** Stojí před Netlify a jeho konfigurace v repu
není. Když se web chová jinak, než odpovídá kódu, podezřívej napřed CF.

**`public/_redirects` se generuje**, needituj ho ručně —
`tools/gen_redirects.py` ho skládá ze `src/data/slug_remap.json` a běží
v rámci `npm run data`. Po přeřazení hry na jinou platformu je tedy potřeba
pustit `npm run data`, jinak stará adresa zůstane bez 301.

**Texty „Čím začít“ (`src/data/platform_picks.json`) jsou jen česky** a na
cizojazyčných stránkách platforem se vypisují tak, jak jsou. Názvy platforem
už přeložené jsou (větev výš), tohle je zbylý zdroj míchaných jazyků.

## Co čeká

- **140 her bez článku a 491 studií bez medailonku** — hlavní věc pro novou
  žádost o AdSense. Zadáno 1. 1. 2027, běží v samostatné relaci.
- **~470 her** z porovnání katalogu s GOGem. Uživatel se rozhodl u ~190 skončit
  — kvalita vstupu šla znatelně dolů, u zbytku agenti často hru neznají dost
  dobře na pravdivý článek. Seznam je v `tools/gog_chybejici.json`.
- **32 PC her bez obrázku** — nemá je GOG ani Wikipedie.
- **Zpráva CMP v AdSense** — publikuje Michal (*Ochrana soukromí a zprávy*).
  Až potom se v EHP zase objeví dialog souhlasu; po nasazení větve výš a do publikování
  zprávy platí pro všechny výchozí `denied` (žádné cookies, GA4 posílá jen
  bezcookie signály). Mimo EHP to platí i potom, pokud zpráva necílí i tam.
- **Amazon Associates** — čeká na schválení, pak doplnit do `src/data/obchody.ts`.
