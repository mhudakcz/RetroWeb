export const meta = {
  name: 'gog-klasiky',
  description: 'Doplni do katalogu PC klasiky, ktere nam proti GOGu schazeji, vcetne ceskych clanku',
  phases: [{ title: 'Generate', detail: 'agent na kazdou davku jmenovitych titulu' }],
}

const base = args.base
const jobs = args.jobs

const results = await parallel(jobs.map((j) => () => {
  const prompt = `Idempotentni uloha: doplneni konkretnich PC klasik do katalogu retro webu vcetne plnych ceskych clanku.

KROK 1 – kontrola: Zkus nastrojem Read otevrit ${j.out}
Pokud EXISTUJE a je to VALIDNI JSON pole s alespon ${Math.max(1, j.count - 3)} polozkami, jsi hotov — nic nezapisuj a vrat pouze: SKIP

KROK 2 – prace.

Nactri nastrojem Read soubor ${j.inp}. Je to seznam her, ktere mame doplnit. U kazde je nazev tak, jak ji prodava GOG, rok prvniho vydani, zanry a vyvojar. Tyhle udaje ber jako vodítko, ne jako svate pismo.

Nactri taky ${base}/existing_pc.txt — seznam PC her, ktere uz v katalogu JSOU.

Pro KAZDOU hru ze vstupu vrat jeden objekt. Pozor na tyhle veci:

NAZEV ("name"): pouzij KANONICKY nazev hry, pod kterym vysla, ne nazev gogovskeho vydani.
  "Heroes of Might and Magic 3: Complete" -> "Heroes of Might and Magic III"
  "Empire Earth Gold Edition" -> "Empire Earth"
  "Majesty Gold HD" -> "Majesty: The Fantasy Kingdom Sim"
  Slova jako Gold, Complete, Remastered, HD, Edition, Pack do nazvu nepatri.

Kdyz po tehle uprave zjistis, ze hra UZ JE v existing_pc.txt, VYNECH ji — do vystupu ji nedavej. Radsi o polozku min nez duplicita.

PLATFORMA ("platform"): urci podle roku vydani:
  do 1995 vcetne -> "pc-dos"
  1996 az 2003   -> "pc-9x"
  2004 a pozdeji -> "pc-modern"
Pouzij rok, ktery mas ve vstupu, pokud si nejsi JISTY, ze je spatne.

Objekt vypada takhle:
{
 "platform": "pc-dos | pc-9x | pc-modern",
 "name": "kanonicky anglicky nazev",
 "genre": "zanr cesky nebo bezne uzivanym terminem (napr. \\"Tahova strategie\\", \\"RPG\\", \\"Adventura\\", \\"Simulator\\", \\"FPS\\", \\"Budovatelska strategie\\")",
 "length": "S | M | L | XL (S do 5 h, M 5-15 h, L 15-40 h, XL 40+ h)",
 "year": "rok vydani jako retezec",
 "studio": "vyvojarske studio",
 "flags": [],
 "teaser": "jedna ceska veta, cca 90-140 znaku, ktera hru predstavi na karte",
 "article": "cesky clanek"
}

Pole "flags" muze obsahovat jen tyto hodnoty (a klidne zustat prazdne):
 "mustplay" = zasadni, doporucene i dnes | "puzzle" = logicka hra
 "mature" = pro dospele (nasili, horor) | "homebrew" = neoficialni/komunitni titul

Clanek ("article"):
- CILOVA DELKA 1800–2000 znaku vcetne mezer. Kratsi nez 1750 je chyba.
- Cesky, plynula magazinova reportaz, 2–3 odstavce oddelene prazdnym radkem (\\n\\n).
- Obsah: o cem hra je a jak se hraje, herni mechaniky, technicke provedeni, atmosfera a hudba, dobove prijeti, vliv na zanr, jak pusobi dnes.
- POZOR NA FAKTA: piš jen to, co si o hre skutecne jisty. NIKDY si nevymysli jmena vyvojaru, cisla prodeju, procentualni hodnoceni ani citace recenzi. Radeji obecnejsi formulace nez vymysleny detail.
- Zadne nadpisy ani odrazky. Nazvy her, firem a studii nechavej v originale.
- Prvni veta necht obsahuje nazev hry v **tucnem**.

Kdyz nejakou hru ze seznamu NEZNAS natolik, abys o ni napsal pravdivy clanek, radeji ji VYNECH. Vymysleny clanek je horsi nez chybejici hra.

Uloz nastrojem Write do ${j.out} VALIDNI JSON pole techto objektu.
Uvozovky uvnitr textu escapuj jako \\". Zadny text mimo JSON.
Vrat kratke potvrzeni s poctem her.`
  return agent(prompt, { label: `gog:${j.i}`, phase: 'Generate', model: 'sonnet' })
}))

return { davek: jobs.length, hotovo: results.length }
