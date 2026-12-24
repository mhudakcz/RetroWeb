# -*- coding: utf-8 -*-
"""
Sestaví src/data/gog_odkazy.json — párování PC her z katalogu na GOG.

Build webu tenhle soubor jen čte a na síť nesahá. Katalog GOGu se stahuje
jen při ručním spuštění tohoto nástroje.

Páruje se přísně: stejná hra, případně edice, která ji jasně obsahuje.
Jiný díl série, remake pod stejným holým názvem a nejisté shody se vynechají.

    python tools/gog_odkazy.py              # stáhne katalog a zapíše JSON
    python tools/gog_odkazy.py --katalog x  # použije už stažený katalog
"""
from __future__ import annotations

import argparse
import io
import json
import os
import re
import time
import unicodedata
import urllib.request
from collections import defaultdict

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET = os.path.join(KOREN, "src", "data", "dataset.json")
VYSTUP = os.path.join(KOREN, "src", "data", "gog_odkazy.json")
PC = {"pc-dos", "pc-9x", "pc-modern"}

HLAVICKA = {"User-Agent": "RetroWeb/1.0 (katalog GOG)"}
API = (
    "https://catalog.gog.com/v1/catalog?limit=48&page={page}"
    "&order=desc%3Atrending&countryCode=CZ&locale=en-US&currencyCode=CZK"
    "&productType=in%3A{typ}"
)

# Fráze edice. Sundávají se z názvu, protože nemění, o kterou hru jde.
# Holá slova jako „game“, „gold“ nebo „plus“ sem nepatří — jsou součástí názvů.
EDICE_FRAZE = [
    "digital deluxe edition",
    "game of the year edition",
    "game of the year",
    "collector's edition",
    "collectors edition",
    "anniversary edition",
    "definitive edition",
    "enhanced edition",
    "complete edition",
    "special edition",
    "deluxe edition",
    "limited edition",
    "ultimate edition",
    "platinum edition",
    "masterpiece edition",
    "gold edition",
    "director's cut",
    "directors cut",
    "goty edition",
    "remastered",
    "remaster",
]
# Samostatná slova na konci názvu, která u GOGu znamenají vydání téže hry.
EDICE_KONCOVKA = {
    "goty", "complete", "deluxe", "gold", "platinum", "enhanced", "hd",
    "classic",
}

SKIP_TITLE = re.compile(
    r"\b(soundtrack|\bost\b|demo|artbook|wallpaper|avatar|\bdlc\b|"
    r"upgrade pack|cosmetic pack|expansion pack|season pass)\b",
    re.I,
)

RIMSKE = [
    (re.compile(r"\bxviii\b"), "18"), (re.compile(r"\bxvii\b"), "17"),
    (re.compile(r"\bxvi\b"), "16"), (re.compile(r"\bxv\b"), "15"),
    (re.compile(r"\bxiv\b"), "14"), (re.compile(r"\bxiii\b"), "13"),
    (re.compile(r"\bxii\b"), "12"), (re.compile(r"\bxi\b"), "11"),
    (re.compile(r"\bx\b"), "10"), (re.compile(r"\bix\b"), "9"),
    (re.compile(r"\bviii\b"), "8"), (re.compile(r"\bvii\b"), "7"),
    (re.compile(r"\bvi\b"), "6"), (re.compile(r"\biv\b"), "4"),
    (re.compile(r"\biii\b"), "3"), (re.compile(r"\bii\b"), "2"),
]


def stahni(url):
    req = urllib.request.Request(url, headers=HLAVICKA)
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.loads(r.read().decode("utf-8"))


def gog_katalog():
    vse = []
    for typ in ("game", "pack"):
        page, pages = 1, 1
        while page <= pages:
            d = stahni(API.format(page=page, typ=typ))
            pages = d.get("pages") or 1
            vse.extend(d.get("products") or [])
            page += 1
            time.sleep(0.12)
        print("  %s: %d" % (typ, sum(1 for p in vse if p.get("productType") == typ)))
    return vse


def year_in_title(title):
    m = re.search(r"\((?:19|20)\d{2}\)", title or "")
    return int(m.group(0)[1:5]) if m else None


def ocisti(title):
    s = title or ""
    s = s.replace("™", " ").replace("®", " ").replace("©", " ").replace("℠", " ")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.replace("’", "'").replace("`", "'").replace("—", " ").replace("–", " ")
    return s


def bez_edice(title):
    s = ocisti(title).lower()
    s = s.replace("&", " and ")
    for fraze in EDICE_FRAZE:
        s = s.replace(fraze, " ")
    s = re.sub(r"\((?:19|20)\d{2}\)", " ", s)
    s = re.sub(r"[^a-z0-9+]+", " ", s)
    slova = s.split()
    while slova and slova[-1] in EDICE_KONCOVKA:
        slova.pop()
    s = " ".join(slova)
    s = " " + s + " "
    for cre, repl in RIMSKE:
        s = cre.sub(repl, s)
    s = re.sub(r"\b(the|a|an)\b", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def last_number(s):
    nums = re.findall(r"\b(\d+)\b", s or "")
    return nums[-1] if nums else None


def je_bundle(title):
    return bool(re.search(r"\s\+\s", title or ""))


def casti_bundle(title):
    return [c.strip() for c in re.split(r"\s*\+\s*", title or "") if c.strip()]


def bez_edice_nech(title):
    """Normalizace bez sundávání edice — pro přesnou shodu názvu."""
    s = ocisti(title).lower().replace("&", " and ")
    s = re.sub(r"\((?:19|20)\d{2}\)", " ", s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    s = " " + s.strip() + " "
    for cre, repl in RIMSKE:
        s = cre.sub(repl, s)
    s = re.sub(r"\b(the|a|an)\b", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def klic(title):
    """Jádro názvu bez edice. U bundlu se nepoužívá — tam se párují části."""
    if je_bundle(title):
        return ""
    return bez_edice(title).replace("+", " ")


def rok_produktu(p):
    d = str(p.get("releaseDate") or "")
    m = re.match(r"(\d{4})", d)
    return int(m.group(1)) if m else None


def purchasable(p):
    if p.get("productType") not in ("game", "pack"):
        return False
    if p.get("productState") not in ("default", "early-access"):
        return False
    if not (p.get("price") or {}).get("final") and not isinstance(p.get("price"), str):
        # stažený zjednodušený katalog má price jako řetězec
        if not p.get("price"):
            return False
    if SKIP_TITLE.search(p.get("title") or ""):
        return False
    os_ = p.get("operatingSystems") or []
    labels = []
    for x in os_:
        if isinstance(x, str):
            labels.append(x.lower())
        elif isinstance(x, dict):
            labels.append(str(x.get("system") or x.get("name") or "").lower())
    if labels and not any(any(k in lab for k in ("win", "mac", "linux", "osx")) for lab in labels):
        return False
    return True


def nase_hry():
    data = json.load(io.open(DATASET, encoding="utf-8"))
    out = []
    for plat in data.get("platforms", []):
        if plat.get("slug") not in PC:
            continue
        for g in plat.get("games") or []:
            year = None
            if g.get("year") and str(g["year"]).isdigit():
                year = int(g["year"])
            nazev = g.get("name") or ""
            jadro = klic(nazev) or bez_edice(nazev).replace("+", " ")
            out.append({
                "slug": g["slug"],
                "name": nazev,
                "year": year,
                "platform": plat["slug"],
                "core": jadro,
                "plain": bez_edice_nech(nazev),
                "num": last_number(jadro),
                "redux": "redux" in nazev.lower(),
                "remake": "remake" in nazev.lower(),
                "pred": bez_edice(nazev.partition(":")[0]).replace("+", " "),
                "za": bez_edice(nazev.partition(":")[2]).replace("+", " ") if ":" in nazev else "",
            })
    return out


def rok_sedi(hra, produkt):
    title = produkt["title"] if isinstance(produkt, dict) else produkt
    ty = year_in_title(title)
    if ty and hra["year"] and abs(ty - hra["year"]) > 1:
        return False
    # GOG u remasteru uvádí rok reedice, ten smí být pozdější. Starší datum
    # u stejně znějícího názvu ale často znamená jinou hru (Thief Gold 1998
    # proti Thief 2014).
    if isinstance(produkt, dict) and hra["year"] and produkt.get("rok"):
        if produkt["rok"] + 3 < hra["year"]:
            return False
    return True


def deluxe_skore(title):
    t = (title or "").lower()
    n = 0
    if "deluxe" in t:
        n += 2
    if "digital deluxe" in t:
        n += 2
    return n


def priprav(produkty):
    by_id = {}
    for p in produkty:
        by_id[p.get("id") or p.get("slug")] = p
    hotove = []
    by_core = defaultdict(list)
    bundly = []
    for p in by_id.values():
        if not purchasable(p):
            continue
        title = p.get("title") or ""
        rec = {
            "id": p.get("id"),
            "title": title,
            "slug": p.get("slug"),
            "productType": p.get("productType"),
            "storeLink": p.get("storeLink") or ("https://www.gog.com/en/game/%s" % p.get("slug")),
            "core": klic(title),
            "plain": bez_edice_nech(title),
            "num": last_number(klic(title) or bez_edice(title)),
            "redux": "redux" in title.lower(),
            "remake": "remake" in title.lower() or "remake" in (p.get("slug") or ""),
            "rok": rok_produktu(p),
        }
        hotove.append(rec)
        if rec["core"]:
            by_core[rec["core"]].append(rec)
        if je_bundle(title):
            rec["casti"] = []
            for cast in casti_bundle(title):
                c = bez_edice(cast).replace("+", " ")
                rec["casti"].append((c, last_number(c)))
            bundly.append(rec)
    return hotove, by_core, bundly


def vyber(kandidati):
    """Nejlepší kandidát, nebo None při nejistotě."""
    if not kandidati:
        return None, None
    kandidati = sorted(
        kandidati,
        key=lambda c: (c[0], deluxe_skore(c[2]["title"]), len(c[2]["title"] or ""), c[2]["slug"]),
    )
    # stejný slug jen jednou
    uniq, seen = [], set()
    for c in kandidati:
        if c[2]["slug"] in seen:
            continue
        seen.add(c[2]["slug"])
        uniq.append(c)
    nej = uniq[0][0]
    stejni = [c for c in uniq if c[0] == nej]
    if len(stejni) == 1:
        return stejni[0], None
    # Deluxe varianta téže edice není jiná hra — bereme základní vydání.
    zaklad = [c for c in stejni if deluxe_skore(c[2]["title"]) == 0]
    if len(zaklad) == 1:
        return zaklad[0], None
    if len(zaklad) > 1:
        # pořád víc stejně dobrých
        return None, stejni
    # všichni jsou deluxe — nechat venku
    return None, stejni


def paruj(hry, by_core, bundly):
    matches, nejiste = {}, []
    for h in hry:
        if not h["core"] or len(h["core"]) < 2:
            continue
        kand = []
        for p in by_core.get(h["core"], []):
            if not rok_sedi(h, p):
                continue
            if p["num"] != h["num"]:
                continue
            if p["remake"] and not h["remake"]:
                continue
            if h["redux"] != p["redux"]:
                continue
            if p["plain"] == h["plain"]:
                rank, why = 0, "exact"
            elif p["productType"] == "game":
                rank, why = 1, "edition"
            else:
                rank, why = 2, "pack"
            kand.append((rank, why, p))

        if not kand:
            for p in bundly:
                if not rok_sedi(h, p):
                    continue
                if h["redux"] != p["redux"]:
                    continue
                casti = p.get("casti") or []
                for c, num in casti:
                    if num != h["num"] and not (h["za"] and c == h["za"]):
                        continue
                    if c == h["core"] or c == h["pred"] or (h["za"] and c == h["za"] and len(h["za"]) >= 4):
                        kand.append((3, "bundle", p))
                        break

        pick, spor = vyber(kand)
        if spor:
            nejiste.append({
                "slug": h["slug"],
                "name": h["name"],
                "year": h["year"],
                "platform": h["platform"],
                "candidates": [{"slug": c[2]["slug"], "title": c[2]["title"]} for c in spor],
            })
            continue
        if not pick:
            continue
        matches[h["slug"]] = {
            "gogSlug": pick[2]["slug"],
            "title": pick[2]["title"],
        }
    return matches, nejiste


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--katalog", help="už stažený JSON katalogu GOG")
    args = ap.parse_args()

    if args.katalog:
        produkty = json.load(io.open(args.katalog, encoding="utf-8"))
        # zjednodušený katalog z vývoje
        for p in produkty:
            if isinstance(p.get("price"), str):
                p["price"] = {"final": p["price"]}
    else:
        print("stahuji katalog GOG …")
        produkty = gog_katalog()
        print("  celkem", len(produkty))

    hry = nase_hry()
    _, by_core, bundly = priprav(produkty)
    matches, nejiste = paruj(hry, by_core, bundly)

    json.dump(matches, io.open(VYSTUP, "w", encoding="utf-8"),
              ensure_ascii=False, indent=2, sort_keys=True)
    print("her PC:", len(hry))
    print("sparovano:", len(matches))
    print("nejistych vynechano:", len(nejiste))
    for n in nejiste:
        print("  ?", n["slug"], n["name"], "->", n["candidates"])
    print("zapsano", VYSTUP)

    # kontrolni vypis paru, ktere se drive rozbijely
    for slug in (
        "pc-dos__doom", "pc-dos__doom-ii-hell-on-earth", "pc-dos__secret-of-monkey-island",
        "pc-dos__monkey-island-2-lechuck-s-revenge", "pc-9x__diablo", "pc-9x__diablo-hellfire",
        "pc-modern__doom", "pc-modern__metro-2033", "pc-modern__metro-2033-redux",
        "pc-9x__half-life", "pc-dos__duke-nukem-3d", "pc-9x__riven-sequel-to-myst",
        "pc-modern__happy-game", "pc-9x__capitalism-plus",
    ):
        print(" ", slug, "->", matches.get(slug))


if __name__ == "__main__":
    main()
