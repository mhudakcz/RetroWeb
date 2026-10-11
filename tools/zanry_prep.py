# -*- coding: utf-8 -*-
"""Pripravi davky pro zanry.workflow.js a slouci jeho vystupy.

Zanrove rozcestniky (/zanry) maji ukazat zanr od prvnich titulu po dnesek.
Samotny seznam her to neudela — ke kazde epose patri odstavec, ktery rekne,
cim zanr v te dobe byl a co ho posunulo. Tenhle skript da agentovi zanr i s
tim, co v katalogu pro kazdou epochu mame, a chce zpet uvod a komentare.

Texty vznikaji rovnou ve vsech ctyrech jazycich, stejne jako u uvodu k seriim
(tools/series_intro.workflow.js) — preklad pres i18n by se u nich choval jako
dalsi davka a zbytecne by se na nej cekalo.

Pouziti:
  python tools/zanry_prep.py <workdir>            pripravi davky
  python tools/zanry_prep.py <workdir> --merge    slouci do src/data/zanry_text.json
"""
import io
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZANRY = ROOT / "src/data/zanry.json"
TEXTY = ROOT / "src/data/zanry_text.json"
JAZYKY = ("cs", "en", "de", "fr")

# Musi sedet s ERY v src/lib/zanry.ts
ERY = [
    ("pocatky", 0, 1985, "Počátky (do 1985)"),
    ("osmibit", 1986, 1994, "8 a 16 bitů (1986–1994)"),
    ("trirozmer", 1995, 2004, "Nástup 3D (1995–2004)"),
    ("hd", 2005, 2014, "HD generace (2005–2014)"),
    ("dnes", 2015, 9999, "Dnešek (2015 a dál)"),
]
# Kolik titulu se agentovi ukaze na epochu. Vic nez tohle uz jen opakuje
# a zadani by se zbytecne nafouklo.
UKAZEK = 28


def _slozit(s: str) -> str:
    """Bez diakritiky — podklady ji nepisou dusledne a vzory v zanry.json
    jsou proto psane bez ni. Musi sedet se `slozit` v src/lib/zanry.ts."""
    s = unicodedata.normalize("NFKD", s)
    return "".join(c for c in s if not unicodedata.combining(c)).lower()


def _hry_zanru(data, z):
    rx = re.compile(z["match"], re.I)
    ex = re.compile(z["exclude"], re.I) if z.get("exclude") else None
    out = []
    for p in data["platforms"]:
        for g in p["games"]:
            gz = g.get("genre") or ""
            slo = _slozit(gz)
            if not rx.search(slo) or (ex and ex.search(slo)):
                continue
            m = re.search(r"\d{4}", str(g.get("year") or ""))
            out.append({
                "name": g["name"],
                "rok": int(m.group()) if m else None,
                "platforma": p["name"],
                "zanr": gz,
            })
    return out


def prepare(work: Path) -> None:
    zanry = json.loads(ZANRY.read_text("utf-8"))
    data = json.loads((ROOT / "src/data/dataset.json").read_text("utf-8"))
    work.mkdir(parents=True, exist_ok=True)

    for i, z in enumerate(zanry):
        hry = _hry_zanru(data, z)
        ery = []
        for klic, od, do, nazev in ERY:
            v = [h for h in hry if h["rok"] is not None and od <= h["rok"] <= do]
            if not v:
                continue
            v.sort(key=lambda h: (h["rok"], h["name"]))
            # vzorek rozprostreny pres epochu, ne prvnich N
            krok = max(1, len(v) // UKAZEK)
            ery.append({
                "klic": klic,
                "nazev": nazev,
                "pocet": len(v),
                "ukazky": [f'{h["name"]} ({h["rok"]}, {h["platforma"]})'
                           for h in v[::krok][:UKAZEK]],
            })
        zadani = {
            "slug": z["slug"],
            "zanr": z["name"]["cs"],
            "pocet": len(hry),
            "ery": ery,
        }
        (work / f"zanr_{i:03d}_in.json").write_text(
            json.dumps(zadani, ensure_ascii=False, indent=1), encoding="utf-8")

    print(f"zanru: {len(zanry)} -> {len(zanry)} davek")
    print(json.dumps({"base": str(work).replace("\\", "/"), "batches": len(zanry)},
                     ensure_ascii=False))


def merge(work: Path) -> None:
    zanry = json.loads(ZANRY.read_text("utf-8"))
    out = json.loads(TEXTY.read_text("utf-8")) if TEXTY.exists() else {}
    pridano = vadne = 0

    for i, z in enumerate(zanry):
        f = work / f"zanr_{i:03d}.json"
        if not f.exists():
            continue
        try:
            got = json.loads(f.read_text("utf-8"))
        except Exception as e:  # noqa: BLE001
            print(f"  [x] {f.name}: {e}")
            vadne += 1
            continue
        intro = {j: (got.get("intro") or {}).get(j, "").strip() for j in JAZYKY}
        if not all(intro.values()):
            print(f"  [x] {z['slug']}: uvod nema vsechny jazyky")
            vadne += 1
            continue
        ery = {}
        for klic, texty in (got.get("ery") or {}).items():
            plne = {j: (texty or {}).get(j, "").strip() for j in JAZYKY}
            if all(plne.values()):
                ery[klic] = plne
        out[z["slug"]] = {"intro": intro, "ery": ery}
        pridano += 1

    TEXTY.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"zanru s textem: {pridano}" + (f", vadnych: {vadne}" if vadne else ""))


def main() -> int:
    a = sys.argv[1:]
    if not a:
        print(__doc__)
        return 1
    work = Path(a[0])
    if not work.is_absolute():
        work = ROOT / work
    merge(work) if "--merge" in a else prepare(work)
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    raise SystemExit(main())
