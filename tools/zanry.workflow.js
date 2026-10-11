export const meta = {
  name: 'zanry',
  description: 'Napise uvod a komentare k epocham zanrovych rozcestniku, rovnou ve ctyrech jazycich',
  phases: [{ title: 'Zanry', detail: 'jeden zanr na agenta, vystup uvod + odstavec ke kazde epose' }],
}

phase('Zanry')
const { base, batches } = typeof args === 'string' ? JSON.parse(args) : args
const pad = (n) => String(n).padStart(3, '0')

const RULES = `Uloha: napsat text k zanrovemu rozcestniku na webu o retro hrani.

Stranka ma ctenari ukazat JEDEN zanr od prvnich titulu po dnesek. Pod uvodem
jsou epochy a v kazde mrizka her z katalogu.

Vstupni JSON ma {slug, zanr, pocet, ery:[{klic, nazev, pocet, ukazky}]}.
"ukazky" jsou skutecne tituly z katalogu pro tu epochu — jsou to podklady,
NE seznam, ktery se ma prepsat do textu.

Co napsat:

1) "intro" — uvod k celemu zanru, 900-1200 znaku, dva az tri odstavce.
   Rekni, cim zanr je, odkud se vzal a proc vydrzel. Ne vycet her.

2) "ery" — ke KAZDE epose ze vstupu jeden odstavec, 450-650 znaku.
   Odstavec ma rict, cim zanr v te dobe byl a co ho posunulo dal: jaka
   technika to umoznila, co se zmenilo v ovladani nebo ve stavbe urovni,
   co tehdy vznikla za podzanr. Dva az tri konkretni tituly z ukazek zminit
   muzes, ale odstavec na nich nesmi stat — kdyz ctenar hru nezna, musi mu
   odstavec porad dat smysl.

Tón: vecny, konkretni, bez superlativu a bez reklamnich frazi. Pise to clovek,
ktery ty hry hral. Zadne "nezapomenutelny zazitek" ani "must-have".

POZOR NA FAKTA: roky, nazvy studii a to, co ktera hra prinesla, musi sedet.
Kdyz si necim nejsi jisty, napis to obecneji. Vymyslene prvenstvi je horsi
nez obecnejsi veta.

Vsechno rovnou ve ctyrech jazycich: cs, en, de, fr. Nejde o doslovny preklad —
v kazdem jazyce to ma znit jako psany text, ne jako prelozena cestina.

Vystup uloz nastrojem Write jako VALIDNI JSON:
{
  "intro": {"cs": "...", "en": "...", "de": "...", "fr": "..."},
  "ery": {
    "<klic epochy>": {"cs": "...", "en": "...", "de": "...", "fr": "..."},
    ...
  }
}
Klice epoch opis ze vstupu. Markdown jen odstavce a **tucne**, zadne nadpisy.
Zadny text mimo JSON.`

const jobs = Array.from({ length: batches }, (_, i) => ({
  i,
  in: `${base}/zanr_${pad(i)}_in.json`,
  out: `${base}/zanr_${pad(i)}.json`,
}))

log(`Zanrove rozcestniky: ${jobs.length} zanru`)

const results = await parallel(jobs.map((j) => () => {
  const prompt = `${RULES}

--- tento zanr ---
Vstupni soubor:  ${j.in}
Vystupni soubor: ${j.out}
Nejdriv zkus Read vystupniho souboru — kdyz uz existuje a je validni JSON
se vsemi ctyrmi jazyky, vrat jen: SKIP`
  return agent(prompt, { label: `zanr:${pad(j.i)}`, phase: 'Zanry', model: 'sonnet' })
}))

return { batches: jobs.length, done: results.filter(Boolean).length }
