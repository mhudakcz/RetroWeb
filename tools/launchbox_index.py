# -*- coding: utf-8 -*-
"""Postavi rejstrik obalu z LaunchBox Games Database.

LaunchBox zverejnuje kompletni metadata sve komunitni databaze jako jeden ZIP
(cca 100 MB). Uvnitr je Metadata.xml se zaznamy <Game> (nazev, platforma, id)
a <GameImage> (id hry, jmeno souboru, typ, region). Obrazky samotne lezi na
images.launchbox-app.com pod tim jmenem souboru.

Proc je to tady: po pruchodu vsemi dosavadnimi zdroji zbylo 533 her bez
obrazku a zbytek je rozprostreny po platformach, kde libretro nema zaznam
(ps2, ps3, psp, nds, wii, xbox-360). LaunchBox presne tyhle platformy pokryva.

Rejstrik se uklada do .i18n-work/launchbox/index.json, aby se pulgigovy XML
nemusel cist pri kazdem stahovani. Soubor je mimo git.

Pouziti:
  python tools/launchbox_index.py            postavi rejstrik (stahne, kdyz chybi)
  python tools/launchbox_index.py --test     jen spocita, kolik her by trefil
"""
import io
import json
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import parse_content as P  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".i18n-work" / "launchbox"
ZIP = CACHE / "metadata.zip"
INDEX = CACHE / "index.json"
STAHNOUT = "http://gamesdb.launchbox-app.com/Metadata.zip"

# Nase slugy -> nazvy platforem v LaunchBoxu. Jen to, co v katalogu mame;
# LaunchBox jich vede 190, vetsina z nich se nas netyka.
PLATFORMY = {
    "3do": "3DO Interactive Multiplayer",
    "amiga": "Commodore Amiga",
    "amstrad-cpc": "Amstrad CPC",
    "arcade": "Arcade",
    "atari-2600": "Atari 2600",
    "atari-5200": "Atari 5200",
    "atari-7800": "Atari 7800",
    "atari-8bit": "Atari 800",
    "atari-lynx": "Atari Lynx",
    "atari-st": "Atari ST",
    "c64": "Commodore 64",
    "cd-i": "Philips CD-i",
    "colecovision": "ColecoVision",
    "dreamcast": "Sega Dreamcast",
    "game-boy": "Nintendo Game Boy",
    "game-boy-advance": "Nintendo Game Boy Advance",
    "game-boy-color": "Nintendo Game Boy Color",
    "game-gear": "Sega Game Gear",
    "gamecube": "Nintendo GameCube",
    "intellivision": "Mattel Intellivision",
    "jaguar": "Atari Jaguar",
    "master-system": "Sega Master System",
    "mega-cd": "Sega CD",
    "mega-drive": "Sega Genesis",
    "mobil": "Apple iOS",
    "msx": "Microsoft MSX",
    "n64": "Nintendo 64",
    "nds": "Nintendo DS",
    "neogeo": "SNK Neo Geo AES",
    "nes": "Nintendo Entertainment System",
    "ngpc": "SNK Neo Geo Pocket Color",
    "pc-9x": "Windows",
    "pc-dos": "MS-DOS",
    "pc-engine": "NEC TurboGrafx-16",
    "pc-modern": "Windows",
    "playstation": "Sony Playstation",
    "ps2": "Sony Playstation 2",
    "ps3": "Sony Playstation 3",
    "ps4": "Sony Playstation 4",
    "ps-vita": "Sony Playstation Vita",
    "psp": "Sony PSP",
    "saturn": "Sega Saturn",
    "sega-32x": "Sega 32X",
    "sg-1000": "Sega SG-1000",
    "snes": "Super Nintendo Entertainment System",
    "3ds": "Nintendo 3DS",
    "switch": "Nintendo Switch",
    "vectrex": "GCE Vectrex",
    "virtual-boy": "Nintendo Virtual Boy",
    "wii": "Nintendo Wii",
    "wii-u": "Nintendo Wii U",
    "wonderswan": "WonderSwan",
    "xbox": "Microsoft Xbox",
    "xbox-360": "Microsoft Xbox 360",
    "xbox-one": "Microsoft Xbox One",
    "zx-spectrum": "Sinclair ZX Spectrum",
}
LB_NA_SLUG = {}
for _s, _lb in PLATFORMY.items():
    LB_NA_SLUG.setdefault(_lb, []).append(_s)

# Poradi, v jakem se bere obal. "Reconstructed" je fanouskovska rekonstrukce
# obalu - porad je to obal te hry, jen nenaskenovany z krabice.
OBAL = ["Box - Front", "Box - Front - Reconstructed", "Fanart - Box - Front",
        "Advertisement Flyer - Front", "Arcade - Marquee"]
SNIMEK = ["Screenshot - Gameplay", "Screenshot - Game Title",
          "Screenshot - Game Select", "Screenshot - High Scores"]
# Prednost americke/svetove verze, jako u libretro obalu.
REGIONY = ["North America", "World", "United States", "Europe", "",
           "United Kingdom", "Australia", "Japan"]


def stahni():
    CACHE.mkdir(parents=True, exist_ok=True)
    if ZIP.exists() and ZIP.stat().st_size > 50_000_000:
        return
    print("stahuji metadata LaunchBoxu (~100 MB)...")
    req = urllib.request.Request(STAHNOUT, headers={"User-Agent": "RetroWeb/1.0"})
    with urllib.request.urlopen(req, timeout=900) as r, ZIP.open("wb") as f:
        while True:
            kus = r.read(1 << 20)
            if not kus:
                break
            f.write(kus)
    print("  stazeno " + str(ZIP.stat().st_size // 1_000_000) + " MB")


def _rank(seznam, hodnota):
    try:
        return seznam.index(hodnota)
    except ValueError:
        return len(seznam)


def postav():
    """Jeden pruchod XML: nejdriv <Game>, pak <GameImage>, na konci spojit."""
    hry = {}      # DatabaseID -> [(slug, norm), ...]
    obrazky = {}  # DatabaseID -> [(je_snimek, typ, region, filename), ...]

    with zipfile.ZipFile(ZIP) as z, z.open("Metadata.xml") as raw:
        for _, el in ET.iterparse(io.BufferedReader(raw, 1 << 20), events=("end",)):
            if el.tag == "Game":
                lb = (el.findtext("Platform") or "").strip()
                slugy = LB_NA_SLUG.get(lb)
                if slugy:
                    nazev = (el.findtext("Name") or "").strip()
                    did = (el.findtext("DatabaseID") or "").strip()
                    if nazev and did:
                        norm = P.norm_name(nazev)
                        if norm:
                            hry[did] = [(s, norm) for s in slugy]
                el.clear()
            elif el.tag == "GameImage":
                did = (el.findtext("DatabaseID") or "").strip()
                if did in hry:
                    typ = (el.findtext("Type") or "").strip()
                    fn = (el.findtext("FileName") or "").strip()
                    if fn and (typ in OBAL or typ in SNIMEK):
                        je_snimek = 0 if typ in OBAL else 1
                        obrazky.setdefault(did, []).append((
                            je_snimek,
                            _rank(SNIMEK if je_snimek else OBAL, typ),
                            _rank(REGIONY, (el.findtext("Region") or "").strip()),
                            fn,
                        ))
                el.clear()

    rejstrik = {}
    for did, mista in hry.items():
        polozky = sorted(obrazky.get(did, []))
        obal = next((fn for k, _, _, fn in polozky if k == 0), None)
        snimky = [fn for k, _, _, fn in polozky if k == 1][:4]
        if not obal and not snimky:
            continue
        for slug, norm in mista:
            cil = rejstrik.setdefault(slug, {})
            # Kdyz je pod stejnym normalizovanym nazvem vic zaznamu, vyhrava
            # ten s obalem - druhy byva DLC nebo regionalni varianta.
            if norm not in cil or (obal and not cil[norm].get("obal")):
                cil[norm] = {"obal": obal, "snimky": snimky}

    INDEX.parent.mkdir(parents=True, exist_ok=True)
    INDEX.write_text(json.dumps(rejstrik, ensure_ascii=False), "utf-8")
    celkem = sum(len(v) for v in rejstrik.values())
    print("rejstrik: " + str(celkem) + " her na " + str(len(rejstrik)) +
          " platformach -> " + str(INDEX.relative_to(ROOT)))
    return rejstrik


def test(rejstrik=None):
    """Kolik her bez obrazku by LaunchBox trefil."""
    if rejstrik is None:
        rejstrik = json.loads(INDEX.read_text("utf-8"))
    data = json.loads((ROOT / "src/data/dataset.json").read_text("utf-8"))
    trefa = mimo = 0
    po_platformach = {}
    for p in data["platforms"]:
        idx = rejstrik.get(p["slug"], {})
        for g in p["games"]:
            if g.get("gallery"):
                continue
            if P.norm_name(g["name"]) in idx:
                trefa += 1
                po_platformach[p["slug"]] = po_platformach.get(p["slug"], 0) + 1
            else:
                mimo += 1
    print("\nher bez obrazku: " + str(trefa + mimo) +
          ", z toho v LaunchBoxu: " + str(trefa))
    for s, k in sorted(po_platformach.items(), key=lambda x: -x[1])[:20]:
        print("  " + s.ljust(16) + " " + str(k))


if __name__ == "__main__":
    if "--test" in sys.argv and INDEX.exists():
        test()
    else:
        stahni()
        test(postav())
