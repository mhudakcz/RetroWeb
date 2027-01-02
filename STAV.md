# Stav webu

Živý popis toho, kde RetroWeb je. **Udržuj ho aktuální** — pravidla v `AGENTS.md`.
Historické zápisy (`DALSI-KROKY.md`, `FRONTA.md`) sem nepatří a jsou zastaralé.

Poslední aktualizace: **2. 1. 2027**

---

## Co je nasazené

`main` = `5f6f392`, a to je i to, co běží na <https://retroweb.eu>. Ověřeno
23. 12. 2026: 7 690 her, 7 420 obrázků, 77 platforem.

V PR větvi `cursor/contact-form-games-f061` je k 1. 1. 2027 po `parse_content.py`
7 695 her a 7 425 her s obrázkem. To ještě není na produkci.

| oblast | stav |
|---|---|
| katalog | 7 690 her ve 4 jazycích (CZ, EN, DE, FR) |
| překlady | hry, platformy, studia i hardware kompletní |
| žánry | 99,9 % se zobrazuje v jazyce stránky |
| DLC u her | nasazeno 23. 12. 2026 — 197 her, 355 rozšíření, ve všech 4 jazycích. Sekce „Významná rozšíření" na stránce hry |
| souhlas s cookies | živý, Consent Mode v2, výchozí `denied` — ověřeno: před souhlasem 0 cookies |
| sitemapy | `sitemap-index.xml`, `-hry`, `-prioritni` — všechny 200. `/sitemap.xml` je 404 **správně**, robots.txt ukazuje na index |

## Co je rozdělané a NENÍ nasazené

Čtyři větve, žádná není v `main`. Před sloučením viz pravidlo o rebase v `AGENTS.md`.

| větev | z | obsah |
|---|---|---|
| `cursor/contact-form-games-f061` | 1. 1. 2027 | pět her z kontaktního formuláře: Wardrome (Classic), Foxík: Vánoční osmibitovka, Crownwatch, xFPS a Exaverse: Dinosaur Roguelite. Jen v PR, nenasazeno. Rok Wardrome je 2002 podle oficiálního webu; IndieDB uvádí 2003 a navrhovatel psal 2007. České teasery a články byly 1. 1. 2027 přepsané od základu — první verze se nelíbily, poznaly se podle šablony „… z roku 2026;" u všech pěti teaserů. Překlady EN/DE/FR jsou s nimi srovnané. Ve studiu u Wardrome je „Wardrome / Ricardo Antonio Piana" — tým i jeho správce, protože samostatného vydavatele se nedohledal. |
| `cursor/opravy-textu-sci-fi-her` | 2. 1. 2027 | ověřené opravy textů u sci-fi her: 173 záznamů v češtině a odpovídající místa v EN/DE/FR, k tomu studio, rok a žánr u 10 her. Zapsáno do zdrojů (`articles/*.json`, `game_teasers.json`, `game_meta.json`, `extra_games.json`), `dataset.json` je vygenerovaný přes `parse_content.py`. Opravy vznikly při kontrole Sci-fi webu, který texty přebírá; ověřovalo se proti Wikipedii a dalším webům, zbytek katalogu kontrolou neprošel. |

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

**Changelog u DLC se doplňoval zpětně.** Nasazení z 23. 12. 2026 záznam
nedostalo, ač ho `PRAVIDLA-HER.md` bod 13 vyžaduje u každého nasazení. Doplnil
se 1. 1. 2027 ve větvi `cursor/contact-form-games-f061` pod datem 23. 12. 2026,
tedy datem skutečného nasazení. **Další várka DLC si musí přidat vlastní
záznam** — tenhle pokrývá jen prvních 197 her a 355 rozšíření.

**Na větvi může pracovat víc agentů najednou.** 1. 1. 2027 vznikly k těmhle pěti
hrám dvoje překlady nezávisle na sobě, protože dvě relace sáhly na tutéž větev.
Před prací na sdílené větvi se vyplatí `git fetch` a podívat se, co na ní mezitím
přibylo.

**Hry na platformě, kde nevyšly.** Star Trek: Judgment Rites je vedený na Amize, vyšel ale jen pro DOS
a Macintosh (zjištěno 2. 1. 2027). U Star Wars: TIE Fighter na Amize je stejné podezření, neověřené. Texty
jsou opravené, samotné zařazení ne — znamená to nový slug, obrázky, překlady a přesměrování.

## Co čeká

- **~470 her** z porovnání katalogu s GOGem. Uživatel se rozhodl u ~190 skončit
  — kvalita vstupu šla znatelně dolů, u zbytku agenti často hru neznají dost
  dobře na pravdivý článek. Seznam je v `tools/gog_chybejici.json`.
- **32 PC her bez obrázku** — nemá je GOG ani Wikipedie.
- **Další várka DLC** — první dávka (úzký výběr: must-play od 2005 a PC datadisky
  1995–2004) je nasazená. Rozšíření výběru se zadalo 1. 1. 2027 a dělá se v jiné
  relaci. Nástroje jsou idempotentní, hotové se přeskočí: `tools/dlc_fakta.py`
  (fakta ze Steamu), `dlc_prep.py` (dávky a slučování), `dlc_i18n.py` (překlad).
- **Amazon Associates** — čeká na schválení, pak doplnit do `src/data/obchody.ts`.
