#!/usr/bin/env python3
"""Vygeneruje public/_redirects ze src/data/slug_remap.json.

Proc: kdyz se hra preradi na jinou platformu, zmeni se jeji slug — `arcade__
final-fight` se stalo `cps__final-fight`. Stara adresa ale zustava v indexu
Googlu a v odkazech zvenku, a bez pravidla vraci 404. Overeno 1. 1. 2027:
/hry/arcade__final-fight/ → 404. Ve ctyrech jazycich je to 116 mrtvych adres.

Soubor se generuje, **neupravuj ho rucne** — prepise ho prvni spusteni.
Pousti se spolu s parserem (`npm run data`), protoze slug_remap.json se meni
prave pri prerazovani her.

Navic presmeruje stare sitemapy (/sitemap-0.xml, /sitemap-2.xml), na ktere se
Google podle URL Inspection jeste odkazuje a ktere dnes vraci 404.
"""

import json
from pathlib import Path

KOREN = Path(__file__).resolve().parent.parent
REMAP = KOREN / "src" / "data" / "slug_remap.json"
CIL = KOREN / "public" / "_redirects"

# Jazyky webu. Cestina je na korenu, ostatni maji prefix.
PREFIXY = ["", "/en", "/de", "/fr"]

HLAVICKA = """# === GENEROVANY SOUBOR — needituj ===
# Vznika z src/data/slug_remap.json skriptem tools/gen_redirects.py.
# Po zmene slug_remap.json pust `npm run data` (nebo skript primo).
#
# Netlify cte pravidla shora dolu, prvni shoda vyhrava. Pravidla z
# netlify.toml se vyhodnocuji driv nez tenhle soubor; ta resi jen presun ze
# stare netlify.app domeny, takze si nepreka.
"""


def radky() -> list[str]:
    remap = json.loads(REMAP.read_text(encoding="utf-8"))
    out = [HLAVICKA, "", "# Hry prerazene na jinou platformu (slug_remap.json)."]
    for stary, novy in sorted(remap.items()):
        for p in PREFIXY:
            out.append(f"{p}/hry/{stary}/   {p}/hry/{novy}/   301")
    out += [
        "",
        "# Stare sitemapy. Generovala je integrace @astrojs/sitemap, nez ji web",
        "# nahradil vlastnimi; Google je zna z drivejska a dostava na nich 404.",
        "/sitemap-0.xml   /sitemap-index.xml   301",
        "/sitemap-2.xml   /sitemap-index.xml   301",
        "",
    ]
    return out


def main() -> None:
    text = "\n".join(radky())
    CIL.write_text(text, encoding="utf-8", newline="\n")
    pocet = sum(1 for r in text.splitlines() if r and not r.startswith("#"))
    print(f"{CIL.relative_to(KOREN)}: {pocet} pravidel")


if __name__ == "__main__":
    main()
