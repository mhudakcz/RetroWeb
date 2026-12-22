# -*- coding: utf-8 -*-
"""
Připraví dávky pro dlc.workflow.js a sloučí jeho výstupy.

Proč jde do dávky 40 her, když se článků posílalo osm: **většina her žádné
významné DLC nemá**, takže agent u nich vrací prázdno. Objem výstupu, ne
vstupu, je to, co naráží na strop — a tady je výstup malý.

Kde to jde, dostane agent **ověřená fakta ze Steamu** (`dlc_fakta.json`,
vyrábí `dlc_fakta.py`): názvy a roky tak, jak je vede obchod. Jeho úkolem pak
není vzpomínat, ale vybrat, co z toho je významné, a napsat k tomu větu.
U her, které Steam nezná — konzolové exkluzivity a staré PC datadisky — se
opírá o znalost a má pokyn raději vynechat než hádat.

Zapisuje do `game_meta.json` pole `dlc`:
    "pc-9x__heroes-of-might-and-magic-iii": {
      "dlc": [{"name": "Armageddon's Blade", "year": "1999", "note": "..."}]
    }

Použití:
    python tools/dlc_prep.py <workdir> [--davka 40]
    python tools/dlc_prep.py <workdir> --merge
"""
import glob
import io
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

DATASET = ROOT / "src/data/dataset.json"
META = ROOT / "src/data/game_meta.json"
FAKTA = ROOT / "tools/dlc_fakta.json"

PC = ("pc-dos", "pc-9x", "pc-modern")


def rok_hry(g):
    m = re.search(r"\d{4}", str(g.get("year") or ""))
    return int(m.group()) if m else None


def kandidati():
    d = json.loads(DATASET.read_text("utf-8"))
    out = []
    for p in d["platforms"]:
        for g in p["games"]:
            r = rok_hry(g)
            must = "mustplay" in (g.get("flags") or [])
            je_pc = p["slug"] in PC
            if (must and r and r >= 2005) or (je_pc and r and 1995 <= r <= 2004):
                out.append({
                    "slug": g["slug"],
                    "name": g["name"],
                    "platforma": p["name"],
                    "rok": r,
                    "studio": g.get("studio"),
                })
    return out


def pripravit(work, davka):
    vse = kandidati()
    fakta = json.loads(FAKTA.read_text("utf-8")) if FAKTA.exists() else {}

    # Hry, u kterych Steam RIKA, ze DLC nema, se vubec neposilaji. Je to
    # tvrdy udaj od obchodu, ktery hru prodava — spolehlivejsi nez cokoli,
    # co by k tomu agent dodal. Konzolove exkluzivity, ktere Steam nezna
    # (steam: null), se posilaji dal: tam prazdne pole nic nedokazuje.
    posilane, odfiltrovano = [], 0
    for k in vse:
        f = fakta.get(k["slug"])
        if f and f.get("steam") and not f.get("dlc"):
            odfiltrovano += 1
            continue
        if f and f.get("dlc"):
            k["steamDlc"] = [{"nazev": x["nazev"], "rok": x["rok"]}
                             for x in f["dlc"]]
        posilane.append(k)

    # Od nejnovejsich k nejstarsim. DLC je u novych her hustsi, takze prvni
    # davky nesou nejvic vysledku a da se podle nich posoudit kvalita driv,
    # nez se protoci cely vyber. U her bez roku se neda radit — jdou nakonec.
    posilane.sort(key=lambda k: (k["rok"] is not None, k["rok"] or 0), reverse=True)

    work.mkdir(parents=True, exist_ok=True)
    plan = []
    for i in range(0, len(posilane), davka):
        cast = posilane[i:i + davka]
        c = i // davka + 1
        soubor = work / f"dlc_{c:02d}_in.json"
        soubor.write_text(json.dumps(cast, ensure_ascii=False, indent=1), "utf-8")
        plan.append({
            "i": c,
            "inp": str(soubor).replace("\\", "/"),
            "out": str(work / f"dlc_{c:02d}_out.json").replace("\\", "/"),
            "count": len(cast),
        })
    (work / "plan.json").write_text(
        json.dumps(plan, ensure_ascii=False, indent=1), "utf-8")

    s_fakty = sum(1 for k in posilane if k.get("steamDlc"))
    print(f"kandidatu: {len(vse)}")
    print(f"  Steam potvrdil, ze DLC nema: {odfiltrovano}  <- neposila se")
    print(f"  k projeti: {len(posilane)}, z toho s fakty ze Steamu: {s_fakty}")
    print(f"  davek po {davka}: {len(plan)}")
    return 0


def merge(work):
    d = json.loads(DATASET.read_text("utf-8"))
    znamy = {g["slug"] for p in d["platforms"] for g in p["games"]}
    meta = json.loads(META.read_text("utf-8")) if META.exists() else {}

    pridano_her = pridano_dlc = preskoceno = 0
    duvody = {}

    def zahod(x):
        duvody[x] = duvody.get(x, 0) + 1

    for f in sorted(work.glob("dlc_*_out.json")):
        try:
            got = json.loads(f.read_text("utf-8"))
        except Exception as e:  # noqa: BLE001
            print(f"  [x] {f.name}: {e}")
            continue
        if not isinstance(got, dict):
            print(f"  [x] {f.name}: neni objekt")
            continue
        for slug, polozky in got.items():
            if slug not in znamy:
                zahod("neznamy slug"); preskoceno += 1; continue
            if not isinstance(polozky, list) or not polozky:
                continue
            cisté = []
            for it in polozky:
                nazev = (it.get("name") or "").strip()
                veta = (it.get("note") or "").strip()
                if not nazev or len(veta) < 120:
                    zahod("bez nazvu nebo prilis kratky popis"); continue
                rok = re.search(r"\d{4}", str(it.get("year") or ""))
                cisté.append({
                    "name": nazev,
                    "year": rok.group() if rok else "",
                    "note": veta,
                })
            if not cisté:
                preskoceno += 1
                continue
            meta.setdefault(slug, {})["dlc"] = cisté
            pridano_her += 1
            pridano_dlc += len(cisté)

    META.write_text(json.dumps(meta, ensure_ascii=False, indent=1, sort_keys=True),
                    encoding="utf-8")
    print(f"her s DLC: {pridano_her}, polozek celkem: {pridano_dlc}, "
          f"preskoceno: {preskoceno}")
    for k, v in sorted(duvody.items(), key=lambda x: -x[1]):
        print(f"   {v:4d}x {k}")
    return 0


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    work = Path(sys.argv[1])
    if "--merge" in sys.argv:
        return merge(work)
    davka = (int(sys.argv[sys.argv.index("--davka") + 1])
             if "--davka" in sys.argv else 40)
    return pripravit(work, davka)


if __name__ == "__main__":
    raise SystemExit(main())
