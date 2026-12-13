# -*- coding: utf-8 -*-
"""
Co z GOGu v katalogu nemáme.

GOG prodává přes šest tisíc her a velká část je přesně to, o čem RetroWeb
píše — DOSové a devadesátkové klasiky, které tam někdo udržel při životě.
Tenhle nástroj stáhne jejich katalog, porovná ho s naším a vypíše, co nám
schází, seřazené podle toho, jak moc to lidi mají rádi.

Porovnává se podle názvu, a ten je u her zrádný. „Heroes of Might and Magic 3:
Complete" a „Heroes of Might and Magic III" je tatáž hra; „DOOM (2016)"
a „DOOM" nikoli. Proto se z názvu odřezávají jen vydání (Enhanced Edition,
GOTY, Remastered…), římské číslice se převádějí na arabské a ročník
v závorce se nechává, protože rozlišuje remaky od originálů.

Použití:
    python tools/gog_mezery.py              # top 60 chybějících
    python tools/gog_mezery.py --do 1999    # jen hry vydané do roku 1999
    python tools/gog_mezery.py --vse        # kompletní seznam do souboru
"""
import io
import json
import os
import re
import sys
import time
import urllib.request

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET = os.path.join(KOREN, "src", "data", "dataset.json")
VYSTUP = os.path.join(KOREN, "tools", "gog_chybejici.json")

API = ("https://catalog.gog.com/v1/catalog?limit=48&page={strana}"
       "&order=desc%3Atrending&productType=in%3Agame"
       "&countryCode=CZ&locale=en-US&currencyCode=CZK")

HLAVICKA = {"User-Agent": "RetroWeb/1.0 (porovnani katalogu)"}

# Vydání, edice a přívěsky, které nedělají jinou hru.
EDICE = re.compile(
    r"\b(enhanced|extended|complete|definitive|remastered|remaster|"
    r"game of the year|goty|gold|platinum|deluxe|ultimate|special|"
    r"anniversary|collector'?s?|director'?s? cut|redux|hd|"
    r"edition|collection|bundle|pack|classic)\b", re.I)

RIMSKE = {
    " i ": " 1 ", " ii ": " 2 ", " iii ": " 3 ", " iv ": " 4 ", " v ": " 5 ",
    " vi ": " 6 ", " vii ": " 7 ", " viii ": " 8 ", " ix ": " 9 ", " x ": " 10 ",
    " xi ": " 11 ", " xii ": " 12 ", " xiii ": " 13 ",
}


def stahni(url):
    req = urllib.request.Request(url, headers=HLAVICKA)
    with urllib.request.urlopen(req, timeout=45) as r:
        return r.read().decode("utf-8", "replace")


def norm(nazev):
    """Název na porovnání. Ročník v závorce se ZÁMĚRNĚ nechává."""
    s = (nazev or "").lower()
    s = s.replace("&", " and ").replace("’", "'")
    # vse za dvojteckou je casto podnazev vydani, ale taky dil serie —
    # proto se odrezava jen kdyz to vypada na edici
    casti = s.split(":")
    if len(casti) > 1 and EDICE.search(casti[-1]):
        s = ":".join(casti[:-1])
    s = EDICE.sub(" ", s)
    s = re.sub(r"[^a-z0-9()]+", " ", s)
    s = " " + s.strip() + " "
    for r, a in RIMSKE.items():
        s = s.replace(r, a)
    return re.sub(r"\s+", " ", s).strip()


def cislo_v(s):
    """Posledni samostatne cislo v nazvu — rozlisuje dily serie."""
    c = re.findall(r"\b(\d+)\b", s or "")
    return c[-1] if c else None


def tvary(nazev):
    """
    Vsechny tvary nazvu, pod kterymi se tataz hra muze objevit.

    Nazvy her jsou zradne: „Broken Sword II: The Smoking Mirror" u nas
    a „Broken Sword 2: Remastered" na GOGu je jedna hra, stejne jako
    „Riven: The Sequel to Myst" a „Riven (1997)". Proto se krome celeho
    nazvu drzi i cast pred dvojteckou a podnazev za ni.
    """
    cely = norm(nazev)
    bez_zavorek = norm(re.sub(r"\([^)]*\)", "", nazev or ""))
    pred, _, za = (nazev or "").partition(":")
    return {
        "cely": cely,
        "bez": bez_zavorek,
        "pred": norm(pred),
        "za": norm(za),
        "cislo": cislo_v(cely),
    }


def nas_katalog():
    d = json.load(io.open(DATASET, encoding="utf-8"))
    cele, pred_dvojteckou, podnazvy = set(), set(), {}
    pocet = 0
    for p in d.get("platforms", []):
        for g in p.get("games", []) or []:
            n = g.get("name") or g.get("title")
            if not n:
                continue
            pocet += 1
            t = tvary(n)
            cele.add(t["cely"])
            if t["bez"]:
                cele.add(t["bez"])
            if t["pred"]:
                pred_dvojteckou.add(t["pred"])
            # Podnazev je silny otisk — „the beast within" nenese nic jineho.
            if t["za"] and len(t["za"].split()) >= 2:
                podnazvy.setdefault(t["za"], set()).add(t["cely"].split()[0])
    return cele, pred_dvojteckou, podnazvy, pocet


def gog_katalog():
    vse, strana = [], 1
    while True:
        try:
            d = json.loads(stahni(API.format(strana=strana)))
        except Exception as e:
            print("  [!] strana %d: %s" % (strana, e))
            break
        p = d.get("products") or []
        if not p:
            break
        vse.extend(p)
        if strana == 1:
            print("  celkem v GOGu:", d.get("productCount"))
        if strana >= (d.get("pages") or 1):
            break
        strana += 1
        if strana % 20 == 0:
            print("    ... strana %d, nacteno %d" % (strana, len(vse)))
        time.sleep(0.25)
    return vse


def rok(p):
    d = p.get("releaseDate") or ""
    m = re.match(r"(\d{4})", d)
    return int(m.group(1)) if m else None


def main():
    do_roku = None
    if "--do" in sys.argv:
        do_roku = int(sys.argv[sys.argv.index("--do") + 1])
    vse = "--vse" in sys.argv

    nase, pred_dv, podnazvy, pocet = nas_katalog()
    print("nas katalog: %d her, %d tvaru nazvu, %d podnazvu" % (pocet, len(nase), len(podnazvy)))
    print("ctu GOG ...")
    produkty = gog_katalog()
    print("  stazeno:", len(produkty))

    def mame(titul):
        """
        Je ta hra u nas, treba pod jinym tvarem nazvu?

        GOG prodava „Carmageddon Max Pack", „Sid Meier's Alpha Centauri
        Planetary Pack" nebo „Beneath a Steel Sky (1994)" — vsechno hry,
        ktere v katalogu mame pod holym nazvem. Proto se zkousi i tvar bez
        zavorek a nakonec jestli nejaky NAS nazev neni zacatkem toho
        gogovskeho.

        Zbyle slovo ale nesmi byt cislo. Jinak by „Heroes of Might and Magic"
        spolklo trojku a „Settlers" dvojku — a to jsou jine hry.
        """
        t = tvary(titul)
        n = t["cely"]
        if not n:
            return True
        if n in nase or (t["bez"] and t["bez"] in nase):
            return True

        # „Broken Sword 2: Remastered" vs nase „Broken Sword II: The Smoking
        # Mirror" — shodne to, co je pred dvojteckou, vcetne cisla dilu.
        if t["pred"] and t["pred"] in pred_dv:
            return True

        # „Gabriel Knight 2: The Beast Within" vs nase „Gabriel Knight: The
        # Beast Within" — podnazev sedi a jde o tutez serii.
        if t["za"] in podnazvy and n.split()[0] in podnazvy[t["za"]]:
            return True

        # Verze typu „Outcast 1.1" — po normalizaci zbude „outcast 1 1".
        bez_verze = re.sub(r"(\s\d){2,}$", "", n).strip()
        if bez_verze != n and bez_verze in nase:
            return True

        for kandidat in (n, t["bez"]):
            if not kandidat:
                continue
            slova = kandidat.split()
            for delka in range(len(slova) - 1, 0, -1):
                zbytek = slova[delka:]
                if len(zbytek) > 2:
                    continue
                if any(re.fullmatch(r"\d+", z) for z in zbytek):
                    continue
                if " ".join(slova[:delka]) in nase:
                    return True
        return False

    chybi = []
    for p in produkty:
        n = norm(p.get("title"))
        if not n or mame(p.get("title")):
            continue
        r = rok(p)
        if do_roku and (r is None or r > do_roku):
            continue
        chybi.append({
            "titul": p.get("title"),
            "rok": r,
            "hodnoceni": p.get("reviewsRating"),
            "recenzi": p.get("reviewsCount"),
            "zanry": [g.get("name") for g in (p.get("genres") or [])],
            "vyvojar": (p.get("developers") or [None])[0],
            "odkaz": p.get("storeLink"),
            "slug": p.get("slug"),
        })

    # Zajima nas, co lidi opravdu hraji: hodnoceni vazene poctem recenzi.
    def vaha(x):
        h = x["hodnoceni"] or 0
        c = x["recenzi"] or 0
        return h * (c ** 0.5)

    chybi.sort(key=vaha, reverse=True)
    print("\nchybi nam: %d z %d" % (len(chybi), len(produkty)))

    json.dump(chybi, io.open(VYSTUP, "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    print("cely seznam:", VYSTUP)

    kolik = len(chybi) if vse else 60
    print("\n%-54s %5s %5s %6s  %s" % ("TITUL", "ROK", "HODN", "RECENZ", "ZANR"))
    for x in chybi[:kolik]:
        print("%-54s %5s %5s %6s  %s" % (
            (x["titul"] or "")[:54], x["rok"] or "?", x["hodnoceni"] or "-",
            x["recenzi"] or "-", ", ".join(x["zanry"][:2])))


if __name__ == "__main__":
    main()
