# Pravidla pro agenty

Na tomhle webu pracuje víc agentů, často paralelně a bez společné paměti. Tenhle
soubor je to jediné, co mezi nimi drží kontext. **Přečti ho dřív, než sáhneš na
kód, a doplň ho dřív, než skončíš.**

Pravidla pro obsah her jsou zvlášť v `PRAVIDLA-HER.md`. Tady je to, co platí
pro práci s repem.

---

## 1. Po sobě nech stav — to je povinnost, ne zdvořilost

**`STAV.md` je živý popis toho, kde web je.** Než skončíš, uveď ho do souladu
s tím, co jsi udělal. Ne deník, ne changelog — git log už existuje. `STAV.md`
odpovídá na otázku, kterou si klade příchozí agent: *co je hotové, co je
rozdělané a na co si dát pozor.*

Konkrétně do něj patří:

- co jsi změnil a **jestli je to nasazené, nebo jen v repu**
- co jsi nedodělal a proč (zvlášť když to vypadá hotově, ale není)
- past, na kterou jsi narazil — ta ušetří příštímu nejvíc času
- čísla, která se mění (počet her, pokrytí obrázky) jen když je zrovna měříš

**Co do `STAV.md` nepatří:** dlouhé výpisy, obsah commit zpráv, plány, které
si vymyslíš sám bez zadání.

### Datuj všechno, co zestárne

Když píšeš číslo nebo tvrzení o stavu, **napiš k tomu datum**. V repu už leží
`DALSI-KROKY.md` (29. 8. 2026) a `FRONTA.md` (22. 9. 2026), které mluví
o katalogu se 4 915 a 6 860 hrami — dnes jich je přes 7 600. Kdo je přečte jako
současný stav, splete se. Jsou to **historické zápisy, ne zadání.**

---

## 2. Větev: řekni v ní, co dělá, a drž ji na aktuálním main

Dlouho žijící větev je v tomhle repu hlavní zdroj nedorozumění.

**Před sloučením větev vždy rebasuj nebo mergni aktuální `main`** a výsledek
projdi — ne jen vyřeš konflikty. Pozadu bývá i to, co git za konflikt
nepovažuje.

Skutečný případ, ať je vidět, proč: větev `cursor/ga4-bot-filter-d5e5` vznikla
37 commitů zpátky, kdy na webu ještě nebyl souhlas s cookies. Má v sobě
komentář „Souhlas s cookies na webu není, takže se tady nic dalšího neřeší."
Mezitím souhlas přibyl, je nasazený a AdSense ho potřebuje. **Sloučit tu větev
tak, jak je, by souhlas tiše odstranilo** — a git by nehlásil nic, protože ten
kód se mezitím přesunul jinam.

Než větev sloučíš, zkontroluj si k ní:

```bash
git log --oneline $(git merge-base main <vetev>)..main | wc -l   # jak je pozadu
git diff main...<vetev> --stat                                    # co opravdu mění
```

---

## 3. Nasazování: push do `main` JE produkce

Netlify staví z gitu, takže **`git push origin main` nasadí web.** Neexistuje
mezikrok, kde by se to dalo rozmyslet.

- **Produkci nasazuj jen na výslovné vyzvání uživatele.** Ne proto, že je práce
  hotová; ne proto, že to dává smysl.
- Rozdělanou práci dávej do větve `cursor/*`, ne do `main`.
- Náhled na GitHub Pages (`.github/workflows/deploy-preview.yml`) běží sám
  z `main`, je pod `/RetroWeb/` a je vyřazený z indexace.

---

## 4. Jak je to postavené (stav k 22. 12. 2026)

**Hosting:** Cloudflare stojí **před** Netlify, nenahrazuje ho — hlavička
`x-nf-request-id` v odpovědi je z Netlify. Konfigurace Cloudflare **není
v repu**, takže změny proxy, cache a pravidel z gitu nepoznáš; když se web
chová jinak, než odpovídá kódu, podezřívej napřed Cloudflare.
Obrázky přes CF cachují (`max-age=31536000, immutable`), HTML ne.

**Data tečou takhle:** zdroje (`extra_games.json`, `game_meta.json`,
`src/data/articles/*.json`, `game_teasers.json`) → `tools/parse_content.py` →
`src/data/dataset.json` → web. **Dataset needituj ručně**, přepíše ho první
parse.

**Měření a reklama:** GA4 `G-P1699EJJD9` a AdSense `ca-pub-2825096419655278`
se vkládají jen v produkčním buildu (`import.meta.env.PROD`) v
`src/layouts/Base.astro`. Je tam **Google Consent Mode v2 s výchozím
`denied`** a vlastní lišta `src/components/Souhlas.astro`. Pořadí v Base.astro
je dané a nesmí se přeházet: nejdřív `consent default`, teprve pak gtag.js.

**Žánry** jsou volný text mapovaný na vícejazyčný slovník — podrobnosti
v hlavičce `tools/zanry_mapa.py`.

---

## 5. Pasti, které už někoho stály čas

| past | jak se jí vyhnout |
|---|---|
| Workflow bez `model:` zdědí model relace (Opus) | všechna generovací workflow mají `model: 'sonnet'` |
| Heredoc v bashi rozbije `\b` v regulárních výrazech na znak 0x08 | soubory s regulárními výrazy zapisuj nástrojem na zápis, ne heredokem |
| `curl` na tomhle stroji padá na revokaci certifikátu | přidej `--ssl-no-revoke` |
| Pořadí u obrázků | vždy `fetch` → `optimize` → `dedupe`, obráceně to rozbije výsledek |
| Dávkoví agenti vrací `SKIP` nad starým výstupem | pracovní adresář napřed vyprázdni; patří do `.i18n-work/`, ne do scratchpadu relace |
| Dlouhý běh spadne na limit relace a vezme s sebou čekající agenty | pouštěj po vlnách, ne všechno najednou |
| Skript píšící soubor zabitý `head`em v rouře ho nedopíše | nech doběhnout celý, filtruj až výstup |

---

## 6. Než ohlásíš hotovo

- [ ] `STAV.md` odpovídá skutečnosti
- [ ] u čísel a tvrzení je datum
- [ ] řekl jsi, co je nasazené a co jen v repu
- [ ] co jsi vynechal, je vyjmenované — ne ponechané na uživateli, aby si všiml
- [ ] po přidání her projetý `PRAVIDLA-HER.md` (teasery, „Proč hrát", obrázky, koláže)
