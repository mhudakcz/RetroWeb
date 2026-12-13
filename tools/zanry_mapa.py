# -*- coding: utf-8 -*-
"""
Napáruje volný text žánru na slovník žánrů.

V katalogu je 1639 různých řetězců žánru na 7690 her a skoro tisíc z nich je
použitý jen jednou. Není to taxonomie, je to volný text: „Akční adventura",
„akční adventura", „Akcni adventura" a „Action-Adventure" jsou čtyři zápisy
téhož. Na cizojazyčných stránkách se navíc vypisoval česky.

Řeší se to ve dvou krocích. Tenhle skript udělá ten mechanický: znormalizuje
zápis (malá písmena, bez diakritiky, sjednocené oddělovače) a napáruje na
src/data/zanry_slovnik.json. Co nedopadne, vypíše do dávek pro agenta, který
zbytek jen zařadí — viz zanry.workflow.js.

Surový řetězec zůstává v datech. Mění se jen to, co se zobrazuje, takže
když mapování chybí, spadne web zpátky na původní text a nic se nerozbije.

Použití:
    python tools/zanry_mapa.py                 # jen vypíše, co by napárovalo
    python tools/zanry_mapa.py --zapsat        # uloží src/data/zanry_mapa.json
    python tools/zanry_mapa.py --davky <dir>   # zbytek do dávek pro agenta
    python tools/zanry_mapa.py --merge <dir>   # přidá rozhodnutí agenta do mapy
"""
import glob
import io
import json
import os
import re
import sys
import unicodedata

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET = os.path.join(KOREN, "src", "data", "dataset.json")
SLOVNIK = os.path.join(KOREN, "src", "data", "zanry_slovnik.json")
MAPA = os.path.join(KOREN, "src", "data", "zanry_mapa.json")

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

# Zapisy, ktere normalizace sama nespoji — synonyma a zkratky.
ALIASY = {
    # Holé „Akční" je v katalogu u 57 her — prídavné jméno bez podstatného.
    "akcni": "akce",
    "action": "akce",
    "action game": "akce",
    "akcni hra": "akce",
    "arcade": "arkada",
    "platformer": "plosinovka",
    "jump n run": "plosinovka",
    "action platformer": "akcni-plosinovka",
    "puzzle platformer": "logicka-plosinovka",
    "cinematic platformer": "filmova-plosinovka",
    "action adventure": "akcni-adventura",
    "adventure": "adventura",
    "point and click": "point-and-click",
    "point and click adventure": "point-and-click",
    "text adventure": "textova-adventura",
    "puzzle adventure": "puzzle-adventura",
    "visual novel": "vizualni-roman",
    "interactive movie": "interaktivni-film",
    "racing": "zavodni",
    "zavodni hra": "zavodni",
    "racing sim": "zavodni-simulace",
    "arcade racing": "arkadove-zavody",
    "fighting": "bojovka",
    "fighting game": "bojovka",
    "bojova hra": "bojovka",
    "versus fighting": "bojovka",
    "beat em up": "beat-em-up",
    "brawler": "beat-em-up",
    "shoot em up": "shmup",
    "shooter": "strilecka",
    "akcni strilecka": "strilecka",
    "first person shooter": "fps",
    "ego shooter": "fps",
    "akcni fps": "fps",
    "third person shooter": "tps",
    "tactical shooter": "takticka-strilecka",
    "takticka strilecka": "takticka-strilecka",
    "rail shooter": "rail-shooter",
    "run and gun": "run-and-gun",
    "run gun": "run-and-gun",
    "sport": "sportovni",
    "sports": "sportovni",
    "sportovni simulace": "sportovni",
    "sports sim": "sportovni",
    "manazer": "sportovni-manazer",
    "sports manager": "sportovni-manazer",
    "strategy": "strategie",
    "turn based strategy": "tahova-strategie",
    "rts": "rts",
    "real time strategy": "rts",
    "real time strategie": "rts",
    "realtimova strategie": "rts",
    "strategie v realnem case": "rts",
    "city builder": "budovatelska-strategie",
    "budovatelska": "budovatelska-strategie",
    "aufbaustrategie": "budovatelska-strategie",
    "4x": "ctyri-x",
    "4x strategy": "ctyri-x",
    "tactics": "taktika",
    "tactical": "taktika",
    "tactics rpg": "takticke-rpg",
    "tactical rpg": "takticke-rpg",
    "srpg": "takticke-rpg",
    "tower defense": "tower-defense",
    "simulation": "simulator",
    "simulace": "simulator",
    "sim": "simulator",
    "flight sim": "letecky-simulator",
    "flight simulator": "letecky-simulator",
    "space sim": "vesmirna-simulace",
    "life sim": "zivotni-simulace",
    "logicka": "logicka-hra",
    "logic puzzle": "logicka-hra",
    "maze": "bludiste",
    "action rpg": "akcni-rpg",
    "arpg": "akcni-rpg",
    "dungeon crawler": "dungeon-rpg",
    "dungeon crawl": "dungeon-rpg",
    "role playing": "rpg",
    "role playing game": "rpg",
    "survival horror": "survival-horor",
    "horror": "horor",
    "stealth": "stealth",
    "stealth akce": "stealth",
    "stealth action": "stealth",
    "rhythm": "rytmicka",
    "rhythm game": "rytmicka",
    "rytmicka hra": "rytmicka",
    "music game": "hudebni",
    "party": "party",
    "party game": "party",
    "party hra": "party",
    "card game": "karetni",
    "karetni hra": "karetni",
    "board game": "deskova",
    "deskova hra": "deskova",
    "quiz": "kviz",
    "trivia": "kviz",
    "educational": "vzdelavaci",
    "idle game": "idle",
    "clicker": "idle",
    "hack and slash": "hack-and-slash",
    "hack n slash": "hack-and-slash",
    "bullet hell": "bullet-hell",
    "danmaku": "bullet-hell",
    "pinball": "pinball",
    "flipper": "pinball",
    "sandbox": "sandbox",
    "wargame": "wargame",
    "war game": "wargame",
    # Hovorove a starsi ceske nazvy, ktere se v katalogu drzi vedle spisovnych.
    "vizualni novela": "vizualni-roman",
    "mlaticka": "beat-em-up",
    "arkadovka": "arkada",
    "arkadove zavodeni": "arkadove-zavody",
    "textovka": "textova-adventura",
    "textova hra": "textova-adventura",
    "strilec": "strilecka",
    "light gun": "light-gun",
    "lightgun": "light-gun",
    "vehicular combat": "vehicular-combat",
    "interactive drama": "interaktivni-film",
    "interaktivni drama": "interaktivni-film",
    "minihra": "minihry",
    "mini hry": "minihry",
}

ODDELOVACE = re.compile(r"\s*[/|,+]\s*|\s+-\s+")


def bez_diakritiky(s):
    rozlozene = unicodedata.normalize("NFKD", s)
    return "".join(z for z in rozlozene if not unicodedata.combining(z))


def norm(s):
    """Zápis na porovnání: malá písmena, bez diakritiky, jen slova a mezery."""
    s = bez_diakritiky((s or "").lower())
    s = s.replace("&", " and ").replace("'", "").replace("’", "")
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def nacti_slovnik():
    polozky = json.load(io.open(SLOVNIK, encoding="utf-8"))
    tabulka = {}
    for p in polozky:
        tabulka[norm(p["slug"])] = p["slug"]
        for jmeno in p["name"].values():
            tabulka.setdefault(norm(jmeno), p["slug"])
    for klic, slug in ALIASY.items():
        tabulka.setdefault(norm(klic), slug)
    return polozky, tabulka


def zkus(text, tabulka):
    """
    Najdi slug pro jeden řetězec žánru.

    Postupuje od nejpřesnějšího k nejhrubšímu: celý zápis, zápis bez závorky,
    a nakonec jednotlivé části kolem lomítka. „Arcade / Plošinovka" tak
    skončí u plošinovky, ne u ničeho.
    """
    cely = norm(text)
    if cely in tabulka:
        return tabulka[cely], "cely"

    bez_zavorky = norm(re.sub(r"\([^)]*\)", " ", text))
    if bez_zavorky and bez_zavorky in tabulka:
        return tabulka[bez_zavorky], "bez zavorky"

    # Casti kolem oddelovace. Bere se prvni, ktera sedi — zapisy jako
    # „Akcni RPG / dungeon" maji hlavni zanr vlevo.
    for cast in ODDELOVACE.split(re.sub(r"\([^)]*\)", " ", text)):
        n = norm(cast)
        if n and n in tabulka:
            return tabulka[n], "cast"

    # V cestine i anglictine nese hlavni zanr POSLEDNI slovo: „akcni arkada"
    # je arkada, „action platformer" je plosinovka, „open-world akce" je akce.
    # Proto se shoda na konci zkousi driv nez na zacatku — a az po shode na
    # cely zapis, aby „Akcni RPG" zustalo akcnim RPG a nestalo se z nej RPG.
    slova = bez_zavorky.split()
    for zacatek in range(len(slova)):
        n = " ".join(slova[zacatek:])
        if n in tabulka:
            return tabulka[n], "konec"

    # Az nakonec zacatek: „sportovni arkada (skateboarding)" a podobne zapisy,
    # kde je za hlavnim zanrem jeste upresneni.
    for delka in range(len(slova), 0, -1):
        n = " ".join(slova[:delka])
        if n in tabulka:
            return tabulka[n], "zacatek"
    return None, None


def zanry_v_katalogu():
    d = json.load(io.open(DATASET, encoding="utf-8"))
    pocty = {}
    for p in d.get("platforms", []):
        for g in p.get("games", []) or []:
            z = (g.get("genre") or "").strip()
            if z:
                pocty[z] = pocty.get(z, 0) + 1
    return pocty


def main():
    pocty = zanry_v_katalogu()
    _, tabulka = nacti_slovnik()

    # Rucne zarazene zanry z drivejska. Automat na ne nedosahne — kdyby se
    # mapa pokazde stavela od nuly, kazde spusteni s --zapsat by tu praci
    # zahodilo. Prepsat je smi jen novy nalez automatu, ne jejich chybeni.
    drivejsi = (json.load(io.open(MAPA, encoding="utf-8"))
                if os.path.exists(MAPA) else {})

    mapa, nenalezene = {}, []
    duvody = {}
    prevzato = 0
    for text, n in sorted(pocty.items(), key=lambda x: -x[1]):
        slug, jak = zkus(text, tabulka)
        if slug:
            mapa[text] = slug
            duvody[jak] = duvody.get(jak, 0) + n
        elif text in drivejsi:
            mapa[text] = drivejsi[text]
            prevzato += 1
        else:
            nenalezene.append((text, n))

    her = sum(pocty.values())
    pokryto = sum(pocty[t] for t in mapa)
    print("ruznych zanru: %d | napárováno: %d | zbyva: %d"
          % (len(pocty), len(mapa), len(nenalezene)))
    print("her pokryto: %d z %d (%.1f %%)" % (pokryto, her, 100.0 * pokryto / her))
    for jak, n in sorted(duvody.items(), key=lambda x: -x[1]):
        print("   %5d her shodou na %s" % (n, jak))
    if prevzato:
        print("   %5d zanru prevzato z drivejsiho rucniho zarazeni" % prevzato)

    if nenalezene:
        print("\nnejcastejsi nenapárované:")
        for text, n in nenalezene[:15]:
            print("   %4d  %s" % (n, text[:56]))

    if "--davky" in sys.argv:
        cil = sys.argv[sys.argv.index("--davky") + 1]
        os.makedirs(cil, exist_ok=True)
        velikost = 120
        davky = [nenalezene[i:i + velikost]
                 for i in range(0, len(nenalezene), velikost)]
        plan = []
        for i, d in enumerate(davky, 1):
            vstup = os.path.join(cil, "zanr_%02d_in.json" % i)
            json.dump([t for t, _ in d], io.open(vstup, "w", encoding="utf-8"),
                      ensure_ascii=False, indent=1)
            plan.append({
                "i": i,
                "inp": vstup.replace("\\", "/"),
                "out": os.path.join(cil, "zanr_%02d_out.json" % i).replace("\\", "/"),
                "count": len(d),
            })
        json.dump(plan, io.open(os.path.join(cil, "plan.json"), "w", encoding="utf-8"),
                  ensure_ascii=False, indent=1)
        slugy = [p["slug"] for p in json.load(io.open(SLOVNIK, encoding="utf-8"))]
        io.open(os.path.join(cil, "slugy.txt"), "w", encoding="utf-8").write(
            "\n".join(slugy))
        print("\ndavek pro agenta: %d po %d zanrech" % (len(plan), velikost))

    if "--merge" in sys.argv:
        cil = sys.argv[sys.argv.index("--merge") + 1]
        platne = {p["slug"] for p in json.load(io.open(SLOVNIK, encoding="utf-8"))}
        stara = (json.load(io.open(MAPA, encoding="utf-8"))
                 if os.path.exists(MAPA) else {})
        mapa.update(stara)
        pridano = zahozeno = 0
        for f in sorted(glob.glob(os.path.join(cil, "zanr_*_out.json"))):
            try:
                d = json.load(io.open(f, encoding="utf-8"))
            except Exception as e:  # noqa: BLE001
                print("  [x] %s: %s" % (os.path.basename(f), e))
                continue
            for text, slug in (d or {}).items():
                if slug in platne and text in pocty:
                    mapa[text] = slug
                    pridano += 1
                else:
                    zahozeno += 1
        print("\nz davek pridano: %d, zahozeno (neplatny slug nebo zanr): %d"
              % (pridano, zahozeno))

    if "--zapsat" in sys.argv or "--merge" in sys.argv:
        json.dump(dict(sorted(mapa.items())), io.open(MAPA, "w", encoding="utf-8"),
                  ensure_ascii=False, indent=1, sort_keys=True)
        pokryto = sum(pocty.get(t, 0) for t in mapa)
        print("\nulozeno: %s (%d zanru, %d her = %.1f %%)"
              % (MAPA, len(mapa), pokryto, 100.0 * pokryto / her))
    elif "--davky" not in sys.argv:
        print("\n(jen nahled — spust s --zapsat)")


if __name__ == "__main__":
    main()
