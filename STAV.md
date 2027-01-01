# Stav webu

Živý popis toho, kde RetroWeb je. **Udržuj ho aktuální** — pravidla v `AGENTS.md`.
Historické zápisy (`DALSI-KROKY.md`, `FRONTA.md`) sem nepatří a jsou zastaralé.

Poslední aktualizace: **1. 1. 2027**

---

## Co je nasazené

`main` = `1c68aa7`, a to je i to, co běží na <https://retroweb.eu>. Ověřeno
22. 12. 2026: 7 690 her, 7 420 obrázků, 77 platforem.

V PR větvi `cursor/contact-form-games-f061` je k 1. 1. 2027 po `parse_content.py`
7 695 her a 7 425 her s obrázkem. To ještě není na produkci.

| oblast | stav |
|---|---|
| katalog | 7 690 her ve 4 jazycích (CZ, EN, DE, FR) |
| překlady | hry, platformy, studia i hardware kompletní |
| žánry | 99,9 % se zobrazuje v jazyce stránky |
| souhlas s cookies | živý, Consent Mode v2, výchozí `denied` — ověřeno: před souhlasem 0 cookies |
| sitemapy | `sitemap-index.xml`, `-hry`, `-prioritni` — všechny 200. `/sitemap.xml` je 404 **správně**, robots.txt ukazuje na index |

## Co je rozdělané a NENÍ nasazené

Čtyři větve, žádná není v `main`. Před sloučením viz pravidlo o rebase v `AGENTS.md`.

| větev | z | obsah |
|---|---|---|
| `cursor/contact-form-games-f061` | 1. 1. 2027 | pět her z kontaktního formuláře: Wardrome (Classic), Foxík: Vánoční osmibitovka, Crownwatch, xFPS a Exaverse: Dinosaur Roguelite. Jen v PR, nenasazeno. Rok Wardrome je 2002 podle oficiálního webu; IndieDB uvádí 2003 a navrhovatel psal 2007. České teasery a články přepsal 1. 1. 2027 večer majitel repa; překlady EN/DE/FR jsou srovnané s těmito texty. |

Tři starší větve:

| větev | z | obsah |
|---|---|---|
| `cursor/aliexpress-gog-affiliate-203f` | 22. 12. | partnerské odkazy AliExpress + GOG, 2 078 ověřených odkazů na GOG u PC her. Staví na aktuálním main. |
| `cursor/supabase-keepalive-e169` | 15. 12. | ping Supabase každé 3 dny. Staví na aktuálním main. |
| `cursor/ga4-bot-filter-d5e5` | 8. 12. | GA4 jen pro živé návštěvy. **37 commitů pozadu — sloučit jen po přepsání, odstranilo by souhlas.** |

**AliExpress Portals je schválený** — klíč `_c37sKqr0` je v `src/data/affiliate.ts`.
**GOG přes Adtraction ještě ne**, `GOG_CHANNEL_ID` je prázdné; dokud je prázdné,
odkazy vedou na obyčejnou stránku produktu a provize z nich neplyne.

## Na co narazit

**AdSense nic neplní.** Na produkci běží automatické reklamy — skript se načte
a vloží blok `ins.adsbygoogle`, ale ten se vrací jako `unfilled` s nulovou
výškou (ověřeno 22. 12. 2026 na domovské stránce). Zároveň **na webu není
certifikovaná CMP** — `window.googlefc` neexistuje a žádný skript Funding
Choices se nenačítá. Vlastní lišta souhlasu certifikovaná není a pro evropský
provoz ji Google neuznává, takže je to nejpravděpodobnější příčina. Řeší se
v účtu AdSense pod *Privacy & messaging*, ne v kódu.

**Cloudflare není vidět z gitu.** Stojí před Netlify a jeho konfigurace v repu
není. Když se web chová jinak, než odpovídá kódu, podezřívej napřed CF.

## Co čeká

- **~470 her** z porovnání katalogu s GOGem. Uživatel se rozhodl u ~190 skončit
  — kvalita vstupu šla znatelně dolů, u zbytku agenti často hru neznají dost
  dobře na pravdivý článek. Seznam je v `tools/gog_chybejici.json`.
- **32 PC her bez obrázku** — nemá je GOG ani Wikipedie.
- **Významná DLC u her** — zadáno 22. 12. 2026, zatím nezačato.
- **Amazon Associates** — čeká na schválení, pak doplnit do `src/data/obchody.ts`.
