export const meta = {
  name: 'dlc-preklad',
  description: 'Prelozi popisy vyznamnych DLC do EN, DE a FR',
  phases: [{ title: 'Preklad', detail: 'sada her na agenta, tri jazyky naraz' }],
}

const jobs = args.jobs

const results = await parallel(jobs.map((j) => () => {
  const prompt = `Idempotentni uloha: preklad popisu DLC do EN, DE a FR pro retro herni web.

KROK 1 – kontrola: Zkus nastrojem Read otevrit ${j.out}
Pokud EXISTUJE a je to VALIDNI JSON objekt, jsi hotov — nic nezapisuj a vrat pouze: SKIP

KROK 2 – prace.

Nactri nastrojem Read soubor ${j.inp}. Je to pole sad; kazda sada ma:
  "name"  — nazev hry (jen pro kontext, neprekladej)
  "slugs" — seznam slugu; KLIC do vystupu je VZDY PRVNI slug ze seznamu
  "dlc"   — pole polozek {name, year, note}, kde "note" je cesky popis

Prelozi "note" kazde polozky do anglictiny, nemciny a francouzstiny.

CO SE NEPREKLADA:
- "name" (nazev DLC) a "year" zustavaji PRESNE jak jsou, znak po znaku
- nazvy her, DLC, postav, lokaci, frakci a studii uvnitr popisu zustavaji
  v originale: Mt. Moonspell, War of the Chosen, Ada Wong, Night City
- cisla, pocty hodin a roky zustavaji stejne

JAK PREKLADAT:
Neprekladej slovo od slova. Napis tutez informaci tak, jak by ji napsal rodily
mluvci toho jazyka — stejna fakta, stejna delka (zhruba 200-320 znaku), stejny
vecny ton bez superlativu a reklamnich frazi.

Pozor na cestinu, ktera se do jinych jazyku neprenasi primo:
- "datadisk" je v EN "expansion", v DE "Erweiterung", v FR "extension"
- "hrac" radeji obejdi: v EN pis o tom, co se ve hre deje, ne "the player does"
- nemcina: slozeniny pis dohromady a sprav padi po predlozkach
- francouzstina: pouzij uzke mezery pred dvojteckou podle typografie, kde to patri

Vystup — objekt se tremi jazyky, uvnitr klic = PRVNI slug sady:
{
 "en": { "<prvni slug>": { "dlc": [ {"name": "...", "year": "...", "note": "..."} ] } },
 "de": { "<prvni slug>": { "dlc": [ ... ] } },
 "fr": { "<prvni slug>": { "dlc": [ ... ] } }
}

Poradi polozek v poli "dlc" MUSI byt stejne jako ve vstupu a pocet taky — kazda
polozka vstupu ma presne jednu polozku ve vystupu, ve vsech trech jazycich.
Zadnou polozku nevynechavej a zadnou nepridavej.

Uloz nastrojem Write do ${j.out} VALIDNI JSON objekt vyse popsaneho tvaru.
Uvozovky uvnitr textu escapuj jako \\". Zadny text mimo JSON.
Vrat kratke potvrzeni s poctem prelozenych sad.`
  return agent(prompt, { label: `dlc-i18n:${j.i}`, phase: 'Preklad', model: 'sonnet' })
}))

return { davek: jobs.length, hotovo: results.length }
