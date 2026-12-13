# -*- coding: utf-8 -*-
"""
Fotky retro handheldů od výrobců.

Z 25 zařízení v hardware_extra.json nemá fotku ani jedno — na stránce je jen
vygenerovaná ilustrace. Anbernic, Retroid a Powkiddy mají obchod na Shopify,
který veřejně vystavuje katalog v JSON, takže se fotka dá vzít přímo od
výrobce. To je i nejpřesnější zdroj: fotí vlastní zboží.

POZOR na párování. Anbernic má RG35XX, RG35XX H, RG35XX SP, RG35XX Plus
a RG35XX Pro. Kdyby se shodovalo jen podle "RG35XX", dostane se ke článku
o jednom modelu fotka úplně jiného. Proto se model porovnává jako celý
token a delší názvy mají přednost před kratšími.

Použití:
    python tools/hw_fotky.py            # jen vypíše, co by spároval
    python tools/hw_fotky.py --stahnout # stáhne a zapíše do hardware_extra.json
"""
import io
import json
import os
import re
import sys
import time
import urllib.request

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXTRA = os.path.join(KOREN, "src", "data", "hardware_extra.json")
CIL = os.path.join(KOREN, "public", "images", "hardware")

OBCHODY = [
    ("Anbernic", "https://anbernic.com"),
    ("Retroid", "https://www.goretroid.com"),
    ("Powkiddy", "https://www.powkiddy.com"),
]

HLAVICKA = {"User-Agent": "RetroWeb/1.0 (katalog hardwaru)"}

# Prislusenstvi se jmenuje po zarizeni, ke kteremu patri, takze se do
# parovani plete. Pouzdro na RG35XX Plus neni RG35XX Plus.
PRISLUSENSTVI = re.compile(
    r"\b(bag|case|shell|protector|protective|cover|pouch|film|tempered|"
    r"cable|charger|adapter|dock|stand|grip|strap|sticker|skin|"
    r"battery|card|holder|lanyard|button|joystick|stick|screen|spare|"
    r"replacement|accessor)", re.I)

# Znacka zarizeni. Bez ni by se 'flip' z Miyoo Flip chytlo na Retroid Flip.
ZNACKY_SLUG = [
    (re.compile(r"^rg\d|^rg\d{2}xx|^rg3|^rg4|^rg5"), "anbernic"),
    (re.compile(r"^miyoo"), "miyoo"),
    (re.compile(r"^powkiddy"), "powkiddy"),
    (re.compile(r"^retroid"), "retroid"),
    (re.compile(r"^trimui"), "trimui"),
    (re.compile(r"^ayn-"), "ayn"),
]


def znacka_zarizeni(slug, nazev):
    for vzor, zn in ZNACKY_SLUG:
        if vzor.match(slug):
            return zn
    n = norm(nazev)
    for _, zn in ZNACKY_SLUG:
        if " " + zn + " " in n:
            return zn
    return None


def stahni(url, binarne=False):
    req = urllib.request.Request(url, headers=HLAVICKA)
    with urllib.request.urlopen(req, timeout=45) as r:
        data = r.read()
    return data if binarne else data.decode("utf-8", "replace")


def katalog(zaklad):
    """Všechny produkty obchodu. Shopify stránkuje po 250."""
    vse = []
    for strana in range(1, 12):
        try:
            d = json.loads(stahni(f"{zaklad}/products.json?limit=250&page={strana}"))
        except Exception as e:
            print(f"    [!] {zaklad} strana {strana}: {e}")
            break
        p = d.get("products") or []
        if not p:
            break
        vse.extend(p)
        time.sleep(0.4)
    return vse


def norm(s):
    """Na porovnání: velká písmena, jen alfanumerika oddělená mezerou."""
    return " " + re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip() + " "


def model(nazev):
    """Z 'Anbernic RG35XX Plus' udělá 'rg35xx plus' — bez značky."""
    n = norm(nazev).strip()
    for z in ("anbernic", "retroid", "powkiddy", "miyoo", "trimui", "ayn"):
        n = re.sub(r"^" + z + r"\b\s*", "", n)
    return n.strip()


def sedi(model_hledany, titulek):
    """
    Obsahuje titulek hledaný model jako celý token?

    Mezery kolem zajistí, ze 'rg35xx' nesedne na 'rg35xxh', a zároveň se
    nevyloučí 'RG35XX Plus', kde je model na začátku delšího názvu.
    """
    return (" " + model_hledany + " ") in norm(titulek)


def delsi_model_jinde(model_hledany, titulek, vsechny_modely):
    """
    Sedí na ten titulek i nějaký DELŠÍ model? Pak patří jemu, ne nám.
    Tím se ubrání, aby 'RG35XX' shráblo fotku 'RG35XX Plus'.
    """
    for m in vsechny_modely:
        if m != model_hledany and len(m) > len(model_hledany) and sedi(m, titulek):
            return True
    return False


def varianta(url, sirka):
    """Shopify umí doručit obrázek v konkrétní šířce."""
    return re.sub(r"(\.(jpg|jpeg|png|webp))(\?.*)?$", "_%dx\\1" % sirka, url)


def ma_obrazek(produkt):
    return bool((produkt.get("images") or []) and produkt["images"][0].get("src"))


def _skore(data):
    """
    Jak moc obrázek vypadá jako prodejní banner, a ne jako fotka zboží.

    Anbernic dává na první místo vánoční akci — sytě červené pozadí s cenou
    a procenty. Taková grafika na článek nepatří a za týden navíc neplatí.
    Čistá produktovka má naopak světlé rohy a červené skoro nic.

    Vrací dvojici (podíl červené, jas rohů); menší červená a vyšší jas je lepší.
    """
    from PIL import Image
    import io as _io

    im = Image.open(_io.BytesIO(data)).convert("RGB")
    im.thumbnail((160, 160))
    px = list(im.getdata())
    if not px:
        return (1.0, 0.0)

    cervenych = sum(
        1 for r, g, b in px
        if r > 110 and r > g * 1.55 and r > b * 1.55
    )
    podil_cervene = cervenych / len(px)

    # Rohy: tam bývá u produktovky prázdné světlé pozadí, u banneru barva.
    s, v = im.size
    k = max(4, min(s, v) // 10)
    rohy = []
    for bod in ((0, 0), (s - k, 0), (0, v - k), (s - k, v - k)):
        vyrez = im.crop((bod[0], bod[1], bod[0] + k, bod[1] + k))
        body = list(vyrez.getdata())
        rohy.append(sum(sum(p) / 3 for p in body) / len(body))
    jas_rohu = sum(rohy) / len(rohy)

    return (podil_cervene, jas_rohu)


# Kde automat vybere spatne, rozhodne clovek. Retroid ma napriklad VSECHNY
# fotky marketingove nastylovane — tmave pozadi, popisky, grafy — takze
# "svetle pozadi = cista produktovka" tam neplati a heuristika sahne po
# obrazku o joysticich misto po konzoli.
RUCNE = {
    "retroid-pocket-5": 1,
}


def nejlepsi_obrazek(produkt, limit=6, slug=None):
    """
    Projde obrázky produktu a vybere ten, co nejmíň vypadá jako reklama.

    Hodnotí se na zmenšenině, aby se kvůli výběru netahaly megabajty.
    """
    obr = [o.get("src") for o in (produkt.get("images") or []) if o.get("src")]
    if slug in RUCNE and len(obr) > RUCNE[slug]:
        return varianta(obr[RUCNE[slug]], 1200)
    nejlepsi, nejskore = None, None
    for url in obr[:limit]:
        try:
            data = stahni(varianta(url, 400), binarne=True)
            cervena, jas = _skore(data)
        except Exception:
            continue
        # Banner poznáme podle červené; mezi zbytkem rozhoduje světlost pozadí.
        # Zaokrouhleni schvalne: rozdil setin procenta cervene nema
        # rozhodovat o tom, ktery CISTY obrazek se vybere — to ma na
        # starost jas pozadi.
        skore = (cervena > 0.12, round(cervena, 2), -jas)
        if nejskore is None or skore < nejskore:
            nejlepsi, nejskore = url, skore
        time.sleep(0.15)
    return varianta(nejlepsi, 1200) if nejlepsi else None


def main():
    stahovat = "--stahnout" in sys.argv
    polozky = json.load(io.open(EXTRA, encoding="utf-8"))
    chybi = [p for p in polozky if not p.get("photo")]
    print(f"Zarizeni bez fotky: {len(chybi)} z {len(polozky)}\n")

    modely = {p["slug"]: model(p["name"]) for p in polozky}
    vsechny = sorted(set(modely.values()), key=len, reverse=True)

    produkty = []
    for znacka, zaklad in OBCHODY:
        print(f"  ctu katalog {znacka} ...")
        k = katalog(zaklad)
        print(f"    {len(k)} produktu")
        produkty.extend((znacka, p) for p in k)

    print()
    nalezeno, nenalezeno = [], []
    for p in chybi:
        m = modely[p["slug"]]
        zn_zar = znacka_zarizeni(p["slug"], p["name"])
        kandidati = []
        for zn, pr in produkty:
            t = pr.get("title", "")
            if not sedi(m, t):
                continue
            if delsi_model_jinde(m, t, vsechny):
                continue
            # Prislusenstvi nese jmeno zarizeni, ale zarizeni to neni.
            if PRISLUSENSTVI.search(t):
                continue
            # Znacka musi sedet v NAZVU produktu, ne jen v obchode — Powkiddy
            # treba prodava i TrimUI, zatimco Retroid Flip neni Miyoo Flip.
            if zn_zar and (" " + zn_zar + " ") not in norm(t):
                continue
            if not ma_obrazek(pr):
                continue
            kandidati.append((zn, pr))
        if not kandidati:
            nenalezeno.append(p["slug"])
            print("  %-22s — NENALEZENO" % p["slug"])
            continue
        # Nejkratsi titulek = nejcistsi zaznam o produktu, ne o prislusenstvi.
        zn, pr = min(kandidati, key=lambda x: len(x[1].get("title", "")))
        url = nejlepsi_obrazek(pr, slug=p["slug"])
        if not url:
            nenalezeno.append(p["slug"])
            print("  %-22s - zadny pouzitelny obrazek" % p["slug"])
            continue
        nalezeno.append((p, zn, pr, url))
        print("  %-22s <- %s: %s" % (p["slug"], zn, pr.get("title", "")[:62]))

    print(f"\nSparovano {len(nalezeno)}, nenalezeno {len(nenalezeno)}")
    if nenalezeno:
        print("  bez fotky zustava:", ", ".join(nenalezeno))

    if not stahovat:
        print("\n(jen nahled — spust s --stahnout, az budou pary v poradku)")
        return

    os.makedirs(CIL, exist_ok=True)
    zapsano = 0
    for p, zn, pr, url in nalezeno:
        pripona = ".jpg" if ".jpg" in url.lower() or ".jpeg" in url.lower() else ".png"
        jmeno = p["slug"] + pripona
        cesta = os.path.join(CIL, jmeno)
        try:
            data = stahni(url, binarne=True)
        except Exception as e:
            print("  [!] %s: %s" % (p["slug"], e))
            continue
        if len(data) < 4000:
            print("  [!] %s: podezrele maly soubor, preskakuji" % p["slug"])
            continue
        with open(cesta, "wb") as f:
            f.write(data)
        p["photo"] = {
            "src": "/images/hardware/" + jmeno,
            "caption": "%s — oficiální fotografie výrobce" % p["name"],
            "fit": "contain",
        }
        zapsano += 1
        time.sleep(0.3)

    json.dump(polozky, io.open(EXTRA, "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)
    print(f"\nStazeno a zapsano: {zapsano}")


if __name__ == "__main__":
    main()
