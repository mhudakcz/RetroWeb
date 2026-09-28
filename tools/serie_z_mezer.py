# -*- coding: utf-8 -*-
"""Z rad s mezerou udela kandidaty na serii pro serie.workflow.js.

tools/series_number_gaps.py najde ciselne rady s dirou (Wizardry 2 a 3, Worms 3).
Cast techto rad ale na webu vubec nema stranku serie — Mario Kart, Suikoden,
Shinobi nebo Wonder Boy v series.json chybely, takze se jejich dily nikde
neukazovaly pohromade.

Skript vezme prave tyhle rady, k nim z katalogu dohleda vsechny hry, jejichz
nazev radu obsahuje, a ulozi je jako davky ve tvaru, ktery cte serie.workflow.js:
[{klic, hry:[{slug, name, platform, year}]}]. Posouzeni, jestli jde opravdu
o serii, uz je na agentovi — cast kandidatu je plana shoda ("Vanguard",
"Sengoku") a cast patri pod jinou, uz existujici serii ("Ultimate Mortal
Kombat" je soucast Mortal Kombat).

Pouziti:
  python tools/serie_z_mezer.py <workdir> [--size 8]
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def rady_s_mezerou() -> list[str]:
    """Nazvy rad, ktere series_number_gaps.py oznacil za nekompletni."""
    import subprocess
    out = subprocess.run(
        [sys.executable, str(ROOT / "tools/series_number_gaps.py")],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
        cwd=str(ROOT),
    ).stdout
    rady = []
    for radek in out.splitlines():
        if radek.startswith("  ") and not radek.strip().startswith(("mame:", "rad s")):
            nazev = radek.strip()
            if nazev:
                rady.append(nazev)
    return rady


def main() -> int:
    a = sys.argv[1:]
    if not a:
        print(__doc__)
        return 1
    work = Path(a[0])
    if not work.is_absolute():
        work = ROOT / work
    size = int(a[a.index("--size") + 1]) if "--size" in a else 8

    serie = json.loads((ROOT / "src/data/series.json").read_text("utf-8"))
    uz_mame = {s["name"].lower() for s in serie}
    # Match retezce uz existujicich serii — kdyz radu chyta nektera z nich,
    # neni to nova serie, jen dil te stare.
    hlidane = set()
    for s in serie:
        for m in s.get("match") or []:
            hlidane.add(m.lower().strip())

    data = json.loads((ROOT / "src/data/dataset.json").read_text("utf-8"))

    skupiny = []
    for rada in rady_s_mezerou():
        r = rada.lower().strip()
        if r in uz_mame or r in hlidane:
            continue
        rx = re.compile(r"(?<![a-z0-9])" + re.escape(r) + r"(?![a-z0-9])")
        hry = []
        for p in data["platforms"]:
            for g in p["games"]:
                if rx.search(g["name"].lower()):
                    hry.append({
                        "slug": g["slug"],
                        "name": g["name"],
                        "platform": p["name"],
                        "year": g.get("year") or "",
                    })
        # Jeden dil neni serie a pet vydani teze hry taky ne.
        if len({h["name"] for h in hry}) < 2:
            continue
        skupiny.append({"klic": r, "hry": hry})

    work.mkdir(parents=True, exist_ok=True)
    n = 0
    for i in range(0, len(skupiny), size):
        (work / f"serie_{i // size:03d}.json").write_text(
            json.dumps(skupiny[i:i + size], ensure_ascii=False, indent=1), "utf-8")
        n += 1

    print(f"kandidatu na serii: {len(skupiny)} -> {n} davek po {size}")
    print(", ".join(s["klic"] for s in skupiny))
    print(json.dumps({"base": str(work).replace("\\", "/"), "batches": n},
                     ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
