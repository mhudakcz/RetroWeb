# -*- coding: utf-8 -*-
"""
Zjistí ze Steamu, která hra vůbec nějaké DLC má.

Smysl je filtrovat, ne psát. Kandidátů na DLC je v katalogu kolem 1300, ale
většina her žádné nemá — posílat na ně agenta znamená platit za to, že vrátí
prázdno. Steam v `appdetails` vrací pole `dlc` s identifikátory, takže se dá
předem oddělit, kde je o čem psát.

Výstup je **surový seznam faktů**, ne hotový obsah: název DLC a rok vydání tak,
jak je vede Steam. Co z toho je významné a jak se to popíše, rozhoduje až
agent — tady jde jen o to, aby měl z čeho vycházet a nemusel si vzpomínat.

Na staré PC datadisky (1995–2004) Steam většinou nestačí: expanze bývají
součástí základního produktu nebo na Steamu vůbec nejsou. Ty projdou bez
faktů a agent se u nich opře o znalost — proto je u nich pokyn raději
vynechat než hádat.

Použití:
    python tools/dlc_fakta.py --vyber            # jen spočítá kandidáty
    python tools/dlc_fakta.py --stahnout [--limit N]
"""
import io
import json
import os
import re
import sys
import time

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(KOREN, "tools"))
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

DATASET = os.path.join(KOREN, "src", "data", "dataset.json")
FAKTA = os.path.join(KOREN, "tools", "dlc_fakta.json")

import fetch_images as FI  # noqa: E402  (sousedni skript, kvuli hledani na Steamu)

PC = ("pc-dos", "pc-9x", "pc-modern")


def rok_hry(g):
    m = re.search(r"\d{4}", str(g.get("year") or ""))
    return int(m.group()) if m else None


def kandidati():
    """
    Hry, u kterych ma smysl DLC vubec hledat.

    Dve skupiny, kazda z jineho duvodu:
      - must-play od roku 2005 — era, kdy DLC existuje
      - PC 1995-2004 — era klasickych datadisku

    Must-play pred rokem 2005 mimo PC se vynechava zamerne: na kazetach
    a cartridgich se DLC nevydavalo, takze by to bylo 344 jistych prazdnych
    odpovedi.
    """
    d = json.load(io.open(DATASET, encoding="utf-8"))
    out = []
    for p in d["platforms"]:
        for g in p["games"]:
            r = rok_hry(g)
            must = "mustplay" in (g.get("flags") or [])
            je_pc = p["slug"] in PC
            moderni = must and r and r >= 2005
            datadisk = je_pc and r and 1995 <= r <= 2004
            if moderni or datadisk:
                out.append({
                    "slug": g["slug"],
                    "name": g["name"],
                    "platforma": p["slug"],
                    "rok": r,
                    "skupina": "moderni" if moderni else "datadisk",
                })
    return out


def dlc_ze_steamu(appid):
    """Seznam DLC u appid -> [(dlc_appid, nazev, rok)]. Prazdne, kdyz zadne."""
    url = ("https://store.steampowered.com/api/appdetails?appids=" + str(appid)
           + "&filters=basic,release_date")
    try:
        data = json.loads(FI.http_get(url))
        blok = data[str(appid)]["data"]
    except Exception:  # noqa: BLE001
        return None
    ids = blok.get("dlc") or []
    if not ids:
        return []
    out = []
    # Nazvy DLC se musi dotahnout zvlast — zakladni zaznam ma jen cisla.
    for did in ids[:40]:
        try:
            dd = json.loads(FI.http_get(
                "https://store.steampowered.com/api/appdetails?appids=%d"
                "&filters=basic,release_date" % did))
            b = dd[str(did)]["data"]
        except Exception:  # noqa: BLE001
            continue
        nazev = (b.get("name") or "").strip()
        if not nazev:
            continue
        m = re.search(r"\d{4}", str((b.get("release_date") or {}).get("date") or ""))
        out.append({"id": did, "nazev": nazev, "rok": int(m.group()) if m else None})
        time.sleep(0.25)
    return out


def main():
    vse = kandidati()
    moderni = [k for k in vse if k["skupina"] == "moderni"]
    datadisky = [k for k in vse if k["skupina"] == "datadisk"]
    print("kandidatu celkem: %d" % len(vse))
    print("   must-play od 2005 (hleda se na Steamu): %d" % len(moderni))
    print("   PC datadisky 1995-2004 (bez Steamu):    %d" % len(datadisky))

    if "--stahnout" not in sys.argv:
        print("\n(jen prehled — spust s --stahnout)")
        return

    limit = (int(sys.argv[sys.argv.index("--limit") + 1])
             if "--limit" in sys.argv else len(moderni))

    hotovo = (json.load(io.open(FAKTA, encoding="utf-8"))
              if os.path.exists(FAKTA) else {})
    zbyva = [k for k in moderni if k["slug"] not in hotovo][:limit]
    print("\nk dotazeni: %d (hotovo uz %d)" % (len(zbyva), len(hotovo)))

    s_dlc = bez = nenalezeno = 0
    for i, k in enumerate(zbyva, 1):
        hits = FI._steam_search(k["name"])
        pick = FI._steam_pick(k["name"], hits) if hits else None
        if not pick:
            hotovo[k["slug"]] = {"steam": None, "dlc": []}
            nenalezeno += 1
        else:
            appid, title = pick
            dlc = dlc_ze_steamu(appid)
            if dlc is None:
                print("  [x] %s: Steam neodpovedel" % k["name"][:40])
                continue
            hotovo[k["slug"]] = {"steam": appid, "steamNazev": title, "dlc": dlc}
            if dlc:
                s_dlc += 1
                print("  [%3d] %-38s %2d DLC" % (i, k["name"][:38], len(dlc)))
            else:
                bez += 1
        if i % 25 == 0:
            json.dump(hotovo, io.open(FAKTA, "w", encoding="utf-8"),
                      ensure_ascii=False, indent=1, sort_keys=True)
            print("    ... prubezne ulozeno, %d zaznamu" % len(hotovo))
        time.sleep(0.3)

    json.dump(hotovo, io.open(FAKTA, "w", encoding="utf-8"),
              ensure_ascii=False, indent=1, sort_keys=True)
    print("\ns DLC: %d | bez DLC: %d | na Steamu nenalezeno: %d" %
          (s_dlc, bez, nenalezeno))
    print("ulozeno: %s" % FAKTA)


if __name__ == "__main__":
    main()
