# -*- coding: utf-8 -*-
"""Pripravi davky pro preklad DLC do EN/DE/FR.

    python tools/dlc_i18n.py .i18n-work/dlc-i18n [--davka 10]

Cte dlc z src/data/dataset.json (ceska data) a zapisuje
<base>/chunks/games_NN_in.json. Agenti pisou games_NN_raw.json ve tvaru
{"en": {klic: {"dlc": [...]}}, "de": {...}, "fr": {...}}, kde klic je prvni
slug sady. Pak:

    python tools/dlc_i18n.py .i18n-work/dlc-i18n --rozbal

prepise preklad na vsechny slugy sady do games_NN_out.json a ten uz sloucí
existujici tools/i18n_merge.py, ktery slucuje po polich — teaser, detail
ani article se tim nepresnou.

Je to idempotentni: hra, ktera uz v nekterem _out.json je, se znovu neposila.
"""
import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = Path(__file__).resolve().parent.parent
DATASET = ROOT / "src" / "data" / "dataset.json"


def hotove(chunks: Path) -> set:
    """Slugy, ktere uz nejaka davka prelozila — at se neplati dvakrat."""
    done = set()
    for f in sorted(chunks.glob("games_*_raw.json")):
        try:
            d = json.loads(f.read_text("utf-8"))
        except Exception:  # noqa: BLE001
            continue
        for loc in ("en", "de", "fr"):
            part = d.get(loc)
            if isinstance(part, dict):
                done |= {s for s, v in part.items()
                         if isinstance(v, dict) and v.get("dlc")}
    return done


def rozbal(base: Path) -> int:
    """raw (jeden klic na sadu) -> out (preklad u kazdeho slugu te sady)."""
    chunks = base / "chunks"
    d = json.loads(DATASET.read_text("utf-8"))
    # prvni slug sady -> vsechny slugy te sady
    podle_podpisu: dict = {}
    for p in d["platforms"]:
        for g in p["games"]:
            if not g.get("dlc"):
                continue
            podpis = json.dumps(g["dlc"], ensure_ascii=False, sort_keys=True)
            podle_podpisu.setdefault(podpis, []).append(g["slug"])
    rodina = {}
    for slugy in podle_podpisu.values():
        for s in slugy:
            rodina[s] = slugy

    souboru = zaznamu = 0
    for f in sorted(chunks.glob("games_*_raw.json")):
        try:
            raw = json.loads(f.read_text("utf-8"))
        except Exception as e:  # noqa: BLE001
            print(f"  [x] {f.name}: {e}")
            continue
        out = {}
        for loc in ("en", "de", "fr"):
            part = raw.get(loc)
            if not isinstance(part, dict):
                continue
            cil = out.setdefault(loc, {})
            for klic, val in part.items():
                if not isinstance(val, dict) or not val.get("dlc"):
                    continue
                for s in rodina.get(klic, [klic]):
                    cil[s] = {"dlc": val["dlc"]}
                    zaznamu += 1
        dst = chunks / f.name.replace("_raw.json", "_out.json")
        dst.write_text(json.dumps(out, ensure_ascii=False, indent=1),
                       encoding="utf-8")
        souboru += 1
    print(f"rozbaleno {souboru} davek, {zaznamu} zaznamu (slug x jazyk)")
    return 0


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    base = Path(sys.argv[1])
    if "--rozbal" in sys.argv:
        return rozbal(base)
    chunks = base / "chunks"
    chunks.mkdir(parents=True, exist_ok=True)
    davka = (int(sys.argv[sys.argv.index("--davka") + 1])
             if "--davka" in sys.argv else 10)

    d = json.loads(DATASET.read_text("utf-8"))
    # Tentyz titul byva na vice platformach a DLC ma stejna. Prekladame jednou
    # na podpis obsahu a vysledek pak rozkopirujeme na vsechny jeho slugy.
    podle_podpisu: dict = {}
    for p in d["platforms"]:
        for g in p["games"]:
            if not g.get("dlc"):
                continue
            podpis = json.dumps(g["dlc"], ensure_ascii=False, sort_keys=True)
            z = podle_podpisu.setdefault(podpis, {"name": g["name"],
                                                  "dlc": g["dlc"],
                                                  "slugs": []})
            z["slugs"].append(g["slug"])

    done = hotove(chunks)
    posilane = [z for z in podle_podpisu.values()
                if not set(z["slugs"]) <= done]
    posilane.sort(key=lambda z: z["name"])

    plan = []
    for i in range(0, len(posilane), davka):
        n = i // davka + 1
        inp = chunks / f"games_{n:02d}_in.json"
        inp.write_text(json.dumps(posilane[i:i + davka], ensure_ascii=False,
                                  indent=1), encoding="utf-8")
        plan.append({
            "i": n,
            "inp": str(inp.resolve()).replace("\\", "/"),
            "out": str((chunks / f"games_{n:02d}_raw.json").resolve()).replace("\\", "/"),
            "count": len(posilane[i:i + davka]),
        })
    (base / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1),
                                    encoding="utf-8")

    polozek = sum(len(z["dlc"]) for z in posilane)
    slugu = sum(len(z["slugs"]) for z in posilane)
    print(f"ruznych sad DLC: {len(podle_podpisu)}, uz hotovych: "
          f"{len(podle_podpisu) - len(posilane)}")
    print(f"k prekladu: {len(posilane)} sad / {polozek} polozek "
          f"/ pokryje {slugu} slugu")
    print(f"davek po {davka}: {len(plan)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
