# -*- coding: utf-8 -*-
"""Pripravi davky pro gog.workflow.js a slouci jeho vystupy.

Porovnani s GOGem (tools/gog_mezery.py) naslo 660 klasik do roku 2005, ktere
v katalogu nemame — hlavne PC strategie a dobrodruzne hry devadesatych let.
Tenhle skript z nich dela davky: kazdemu agentovi preda JMENOVITY seznam her
i s rokem, zanrem a vyvojarem z GOGu, aby nemusel hadat, o kterou hru jde.

Proti newgames_prep.py je rozdil zasadni: tam si agent hry VYBIRA, tady je
dostane. Seznam je overeny proti katalogu, takze se neopakuji.

Platformu urcuje rok vydani. Hranice drzi roky platforem v katalogu:
  do 1995  -> pc-dos      (XT az 486)
  1996-2003 -> pc-9x      (Pentium a Windows 9x)
  2004+     -> pc-modern  (64bit a GPU)

Pouziti:
  python tools/gog_prep.py <workdir> [--pocet 96] [--davka 12] [--od ROK] [--do ROK]
  python tools/gog_prep.py <workdir> --merge
"""
import io
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

CHYBEJICI = ROOT / "tools/gog_chybejici.json"
EXTRA = ROOT / "src/data/extra_games.json"
META = ROOT / "src/data/game_meta.json"
ARTDIR = ROOT / "src/data/articles"
TEASERY = ROOT / "src/data/game_teasers.json"

POVOLENE = {"pc-dos", "pc-9x", "pc-modern"}


def platforma(rok):
    if not rok:
        return None
    if rok <= 1995:
        return "pc-dos"
    if rok <= 2003:
        return "pc-9x"
    return "pc-modern"


sys.path.insert(0, str(Path(__file__).resolve().parent))
import gog_mezery  # noqa: E402  (sousedni skript, kvuli parovani nazvu)


def _norm(name):
    return re.sub(r"[^a-z0-9]+", " ", (name or "").lower()).strip()


def _tvary_katalogu(data):
    """
    Vsechny tvary nazvu her, ktere uz mame.

    Proste _norm nestaci: GOG prodava "Heroes of Might and Magic 3: Complete",
    my mame "Heroes of Might and Magic III". Pro cloveka tataz hra, pro
    porovnani po znacich dve ruzne. Proto se pouziva normalizace z
    gog_mezery.py, ktera rimske cislice prevadi na arabske a odrezava edice.
    """
    tvary = set()
    for p in data["platforms"]:
        for g in p["games"]:
            t = gog_mezery.tvary(g["name"])
            tvary.add(t["cely"])
            if t["bez"]:
                tvary.add(t["bez"])
    tvary.discard("")
    return tvary


def _uz_mame(titul, tvary_kat):
    t = gog_mezery.tvary(titul)
    return bool(t["cely"] in tvary_kat or (t["bez"] and t["bez"] in tvary_kat))


def _slugify(platform, name):
    z = (name or "").lower().replace("&", " and ")
    z = re.sub(r"[^a-z0-9]+", "-", z).strip("-")
    return f"{platform}__{z}"


def cisty_titul(t):
    """GOG davá do nazvu ® a ™. Do katalogu nepatri."""
    t = (t or "").replace("®", "").replace("™", "")
    return re.sub(r"\s{2,}", " ", t).strip()


def pripravit(work, pocet, davka, od, do):
    vse = json.loads(CHYBEJICI.read_text("utf-8"))
    data = json.loads((ROOT / "src/data/dataset.json").read_text("utf-8"))
    zname = {(p["slug"], _norm(g["name"]))
             for p in data["platforms"] for g in p["games"]}
    tvary_kat = _tvary_katalogu(data)

    vybrane = []
    vynechano = 0
    for x in vse:
        r = x.get("rok")
        if not r or (od and r < od) or (do and r > do):
            continue
        plat = platforma(r)
        if not plat:
            continue
        titul = cisty_titul(x["titul"])
        if (plat, _norm(titul)) in zname:
            continue
        # Seznam chybejicich muze byt starsi nez katalog — hry pridane
        # minulou davkou v nem jeste jsou. Agentovi je posilat nemusime.
        if _uz_mame(titul, tvary_kat):
            vynechano += 1
            continue
        vybrane.append({
            "titul": titul,
            "rok": r,
            "platforma": plat,
            "zanry": x.get("zanry") or [],
            "vyvojar": x.get("vyvojar"),
        })
        if len(vybrane) >= pocet:
            break

    work.mkdir(parents=True, exist_ok=True)
    plan = []
    for i in range(0, len(vybrane), davka):
        cast = vybrane[i:i + davka]
        c = i // davka + 1
        soubor = work / f"gog_{c:02d}_in.json"
        soubor.write_text(json.dumps(cast, ensure_ascii=False, indent=1), "utf-8")
        plan.append({
            "i": c,
            "inp": str(soubor).replace("\\", "/"),
            "out": str(work / f"gog_{c:02d}_out.json").replace("\\", "/"),
            "count": len(cast),
        })

    (work / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), "utf-8")
    print(f"her k doplneni: {len(vybrane)}, davek: {len(plan)}"
          f"{f', jiz v katalogu vynechano: {vynechano}' if vynechano else ''}")
    for j in plan:
        prvni = json.loads(Path(j["inp"]).read_text("utf-8"))[0]["titul"]
        print(f"  davka {j['i']:02d}: {j['count']:2d} her, zacina {prvni}")
    return 0


def merge(work):
    data = json.loads((ROOT / "src/data/dataset.json").read_text("utf-8"))
    zname = {(p["slug"], _norm(g["name"])) for p in data["platforms"] for g in p["games"]}
    znamy_slug = {g["slug"] for p in data["platforms"] for g in p["games"]}
    plat_rok = {p["slug"]: p["year"] for p in data["platforms"]}

    extra = json.loads(EXTRA.read_text("utf-8")) if EXTRA.exists() else {}
    meta = json.loads(META.read_text("utf-8")) if META.exists() else {}
    clanky, teasery = {}, {}
    pridano = preskoceno = 0
    duvody = {}

    def zahod(d):
        duvody[d] = duvody.get(d, 0) + 1

    for f in sorted(work.glob("gog_*_out.json")):
        try:
            got = json.loads(f.read_text("utf-8"))
        except Exception as e:  # noqa: BLE001
            print(f"  [x] {f.name}: {e}")
            continue
        if not isinstance(got, list):
            print(f"  [x] {f.name}: neni pole")
            continue
        for it in got:
            plat = (it.get("platform") or "").strip()
            nazev = cisty_titul(it.get("name"))
            clanek = (it.get("article") or "").strip()
            if plat not in POVOLENE or not nazev:
                zahod("neplatna platforma nebo nazev"); preskoceno += 1; continue
            if (plat, _norm(nazev)) in zname:
                zahod("uz v katalogu"); preskoceno += 1; continue
            if len(clanek) < 1300:
                zahod("clanek pod limitem"); preskoceno += 1; continue
            rok = re.search(r"\d{4}", str(it.get("year") or ""))
            if not rok:
                zahod("bez roku"); preskoceno += 1; continue
            y = int(rok.group())
            if y < plat_rok.get(plat, 1970) - 1 or y > 2026:
                zahod("rok mimo rozsah platformy"); preskoceno += 1; continue

            gslug = _slugify(plat, nazev)
            uz_v_extra = any(_slugify(plat, x.get("name", "")) == gslug
                             for x in extra.get(plat, []))
            if gslug in znamy_slug or uz_v_extra:
                zahod("slug uz existuje"); preskoceno += 1; continue

            extra.setdefault(plat, []).append({
                "name": nazev,
                "genre": (it.get("genre") or "").strip(),
                "length": (it.get("length") or "M").strip(),
                "flags": it.get("flags") or [],
            })
            meta.setdefault(gslug, {})["year"] = str(y)
            if (it.get("studio") or "").strip():
                meta[gslug]["studio"] = it["studio"].strip()
            clanky[gslug] = clanek
            if (it.get("teaser") or "").strip():
                teasery[gslug] = it["teaser"].strip()
            znamy_slug.add(gslug)
            zname.add((plat, _norm(nazev)))
            pridano += 1

    EXTRA.write_text(json.dumps(extra, ensure_ascii=False, indent=1), encoding="utf-8")
    META.write_text(json.dumps(meta, ensure_ascii=False, indent=1, sort_keys=True),
                    encoding="utf-8")
    if clanky:
        cil = ARTDIR / "gog.json"
        stare = json.loads(cil.read_text("utf-8")) if cil.exists() else {}
        stare.update(clanky)
        cil.write_text(json.dumps(stare, ensure_ascii=False, indent=1), encoding="utf-8")
    if teasery:
        stare = json.loads(TEASERY.read_text("utf-8")) if TEASERY.exists() else {}
        stare.update(teasery)
        TEASERY.write_text(json.dumps(stare, ensure_ascii=False, indent=1,
                                      sort_keys=True), encoding="utf-8")

    print(f"pridano: {pridano}, preskoceno: {preskoceno}, teaseru: {len(teasery)}")
    for d, n in sorted(duvody.items(), key=lambda x: -x[1]):
        print(f"   {n:4d}x {d}")
    return 0


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    work = Path(sys.argv[1])
    if "--merge" in sys.argv:
        return merge(work)

    def arg(jmeno, vych):
        return int(sys.argv[sys.argv.index(jmeno) + 1]) if jmeno in sys.argv else vych

    return pripravit(work, arg("--pocet", 96), arg("--davka", 12),
                     arg("--od", 0), arg("--do", 2005))


if __name__ == "__main__":
    raise SystemExit(main())
