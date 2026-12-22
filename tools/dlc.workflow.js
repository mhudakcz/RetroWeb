export const meta = {
  name: 'dlc-vyznamna',
  description: 'Doplni k hram vyznamna DLC a datadisky vcetne ceske vety, proc stoji za zminku',
  phases: [{ title: 'DLC', detail: 'davka her na agenta, vetsina vraci prazdno' }],
}

const jobs = args.jobs

const results = await parallel(jobs.map((j) => () => {
  const prompt = `Idempotentni uloha: doplneni VYZNAMNYCH DLC a datadisku ke hram v katalogu retro webu.

KROK 1 – kontrola: Zkus nastrojem Read otevrit ${j.out}
Pokud EXISTUJE a je to VALIDNI JSON objekt, jsi hotov — nic nezapisuj a vrat pouze: SKIP

KROK 2 – prace.

Nactri nastrojem Read soubor ${j.inp}. Je to seznam her: slug, nazev, platforma, rok, studio.
U nekterych je navic pole "steamDlc" — seznam DLC tak, jak je vede Steam, vcetne roku.
Ta data jsou OVERENA. Kdyz je hra ma, vychazej z nich a nevymyslej k nim dalsi polozky.

CO JE VYZNAMNE DLC:
- datadisk nebo expanze, ktera pridava kampan, frakci, region, mechaniku nebo podstatny kus obsahu
  (Heroes of Might and Magic III: Armageddon's Blade, Diablo II: Lord of Destruction,
   The Witcher 3: Blood and Wine, The Elder Scrolls V: Dawnguard)
- obsah, ktery hru zasadne promenil nebo se o nem dodnes mluvi

CO VYZNAMNE NENI — tohle do vystupu NEDAVEJ:
- kosmetika, skiny, barvy, portrety, emotikony
- season passy a balicky, ktere jen sdruzuji jine DLC
- soundtracky, artbooky, digital deluxe pribalky
- mena do hry, zrychlovace postupu, "starter packy"
- jednotlive mapy nebo zbrane bez dalsiho obsahu

U KAZDE hry se rozhodni zvlast. **Vetsina her ve vstupu zadne vyznamne DLC nema — to je
ocekavany vysledek, ne chyba.** Kdyz hra zadne nema, do vystupu ji vubec nedavej.
Kdyz si nejsi jisty, jestli DLC existovalo, hru VYNECH. Vymyslene DLC je horsi nez chybejici.

Pozor na zamenu: DLC musi patrit TOMUTO vydani na TETO platforme. Kdyz hru znas jen
z pozdejsiho remasteru nebo z jine platformy, radeji ji vynech.

Vystup je objekt, kde klic je slug hry a hodnota pole jejich DLC:
{
 "<slug hry>": [
   {
    "name": "nazev DLC v originale, bez nazvu zakladni hry",
    "year": "rok vydani jako retezec, nebo prazdny retezec kdyz ho neznas",
    "note": "cesky popis, 200-320 znaku, dve az tri vety — viz nize"
   }
 ]
}

K POPISU ("note") — tohle je ta cast, na ktere zalezi:

DELKA 200-320 znaku, dve az tri vety. Kratky vycet typu "Pridava lokaci, postavy
a zbrane" je MALO — z takove vety ctenar nepozna, jestli ho to zajima.

Co ma popis obsahnout:
 1. CO to je a co prinasi konkretne — ne "novy obsah", ale co presne: kolik hodin,
    jaka lokace, ktera postava, jaka mechanika.
 2. CIM se to lisi od zakladni hry, nebo proc to stoji za rec — jiny ton, tezsi
    obtiznost, uzavreni pribehu, nejlepe hodnocena cast hry, zmena pravidel.
 3. Kdyz to vis jiste, i jak to dopadlo: jestli se povazuje za vrchol serie,
    jestli se pozdeji stalo soucasti zakladni hry, jestli ho hraci odmitli.

Pis vecne a konkretne, bez superlativu a reklamnich frazi. Nazvy her, DLC, postav
a studii nechavej v originale. Nepis "toto DLC" ani "rozsireni prinasi".

CESTINA MUSI BYT SPRAVNE. Cizi nazvy bud spravne skloni, nebo je nech nesklonne
a opri o ceske slovo — "crossover se serii Contra" je vzdy bezpecnejsi nez
vymysleny tvar. Nevyrabej anglicismy tam, kde cestina slovo ma: pis "vlny
mimozemstanu", ne "alienske vlny".

STRIDEJ ZACATKY. U hry byva DLC vic pod sebou a kdyz kazdy popis zacina stejne,
cte se to jako seznam od stroje. Slovo "Pridava" pouzij nejvys u jedne polozky
ze ctyr; jinde zacni tim, co DLC je, kde se odehrava nebo cim se lisi.

ZA MALO (takhle ne):
 "Přidává lokaci Mt. Moonspell, nové postavy, zbraně a vylepšení."

TAKHLE ANO:
 "Hunting Grounds zavádí zcela nový region Hinterlands s vlastní kampaní na zhruba
  deset hodin a trojicí frakcí, které spolu soupeří nezávisle na hlavním příběhu.
  Oproti základní hře klade větší důraz na průzkum než na souboje a konec kampaně
  se mění podle toho, komu jste cestou pomohli."

 "Samostatná kampaň za Adu Wong, která běží souběžně s hlavním příběhem a vysvětluje,
  co se dělo mimo Leonův pohled. Trvá kolem čtyř hodin, nabízí vlastní lokace i bosse
  a přidává hák, který mění tempo soubojů i pohyb po úrovních."

Maximalne 6 polozek na hru — u her s dlouhou radou DLC vyber ty skutecne podstatne.

Uloz nastrojem Write do ${j.out} VALIDNI JSON objekt vyse popsaneho tvaru.
Kdyz ani jedna hra z davky nema vyznamne DLC, uloz prazdny objekt: {}
Uvozovky uvnitr textu escapuj jako \\". Zadny text mimo JSON.
Vrat kratke potvrzeni s poctem her, ke kterym jsi neco napsal.`
  return agent(prompt, { label: `dlc:${j.i}`, phase: 'DLC', model: 'sonnet' })
}))

return { davek: jobs.length, hotovo: results.length }
