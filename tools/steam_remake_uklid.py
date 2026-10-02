# -*- coding: utf-8 -*-
"""Smaze snimky ze Steamu, ktere patri remaku misto nasi verze hry.

Steam vede remaky pod uplne stejnym nazvem, takze parovani podle jmena na nich
selze: GameCube "Resident Evil 2" dostal snimky z remaku z roku 2019 a PS2
"Mafia" z Definitive Edition. Pozna se to jedine podle roku vydani na Steamu.

fetch_images.py uz tuhle straz ma (viz _steam_screenshots), ale snimky stazene
driv zustaly na disku. Tenhle skript je dohleda zpetne.

Bere jen hry na platformach, ktere uz skoncily — u prubeznych (web, mobil) je
nase verze prave ta steamovska, takze se tam straz neuplatnuje.

Pouziti:
  python tools/steam_remake_uklid.py <platformy> [--od N] [--smazat]
    <platformy>  carkou oddeleny seznam slugu
    --od N       jen snimky stazene v poslednich N minutach (vychozi 180)
    --smazat     bez nej jen vypise, co by smazal
"""
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.argv_backup = list(sys.argv)
sys.argv = ["x"]
import fetch_images as F  # noqa: E402
sys.argv = sys.argv_backup
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

# O kolik let smi byt steamovske vydani novejsi, nez uz jde o jinou hru.
TOLERANCE = 3


def main() -> int:
    a = sys.argv[1:]
    if not a:
        print(__doc__)
        return 1
    platformy = set(a[0].split(","))
    minut = int(a[a.index("--od") + 1]) if "--od" in a else 180
    smazat = "--smazat" in a
    hranice = time.time() - minut * 60

    data = json.loads((ROOT / "src/data/dataset.json").read_text("utf-8"))
    spatne, provereno = [], 0

    for p in data["platforms"]:
        if p["slug"] not in platformy:
            continue
        if p.get("type") in ("web", "mobile"):
            print(f"  [preskoceno] {p['slug']}: prubezna platforma")
            continue
        out = ROOT / "public/images/games" / p["slug"]
        if not out.exists():
            continue
        for g in p["games"]:
            cerstve = [f for f in out.glob(g["slug"] + "-snap*")
                       if f.stat().st_mtime >= hranice]
            if not cerstve:
                continue
            m = F.P.re.search(r"\d{4}", str(g.get("year") or ""))
            if not m:
                continue
            nas_rok = int(m.group())
            provereno += 1
            time.sleep(0.35)
            base = F.P.re.sub(r"\([^)]*\)", " ", g["name"])
            base = base.split(" -ish")[0].split(" / ")[0].strip()
            hit = F._steam_pick(base, F._steam_search(base))
            if not hit:
                continue
            _, rok = F._steam_screenshots(hit[0], limit=1)
            if rok and rok - nas_rok > TOLERANCE:
                spatne.append((p["slug"], g["name"], nas_rok, rok, cerstve))
                print(f"  [x] {p['slug']:16} {g['name'][:42]:42} "
                      f"nase {nas_rok} / Steam {rok}  ({len(cerstve)} souboru)")

    souboru = sum(len(x[4]) for x in spatne)
    print(f"\nprovereno her: {provereno}, z toho remaku: {len(spatne)}"
          f" ({souboru} souboru)")
    if smazat:
        for *_, soubory in spatne:
            for f in soubory:
                f.unlink()
        print(f"smazano: {souboru} souboru")
    elif spatne:
        print("spust znovu s --smazat")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
