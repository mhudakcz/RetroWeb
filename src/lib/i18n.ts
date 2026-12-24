// Lokalizace: čeština (výchozí, na /), angličtina (/en/), němčina (/de/).

export const LOCALES = ['cs', 'en', 'de', 'fr'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'cs';

/** Jazyky, pro ktere se pri buildu opravdu generuji stranky.
 *
 *  Nahled na GitHub Pages stavi jen cestinu: web ve vsech ctyrech mutacich ma
 *  pres 20 000 stranek a bezmala 1 GB, coz je presne strop, ktery GitHub Pages
 *  na web dava. Produkce na Netlify zadny takovy limit nema, takze tam se
 *  stavi vsechno.
 *
 *  Ridi se promennou ONLY_CS=1 pri buildu. Hodnotu dosazuje vite.define
 *  v astro.config.mjs — pres import.meta.env by neprosla, tam Astro pousti jen
 *  promenne s prefixem PUBLIC_. */
declare const __ONLY_CS__: boolean;

export const BUILD_LOCALES: Locale[] = __ONLY_CS__ ? [] : ['en', 'de', 'fr'];

/** getStaticPaths pro stranky pod /[lang]/. */
export const localePaths = () => BUILD_LOCALES.map((lang) => ({ params: { lang } }));

/** Jazyky nabizene v prepinaci — bez tech, ktere se v tomto buildu negeneruji. */
export const SWITCH_LOCALES: Locale[] = [DEFAULT_LOCALE, ...BUILD_LOCALES];

export const LOCALE_NAME: Record<Locale, string> = {
  cs: 'Čeština',
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
};
export const LOCALE_FLAG: Record<Locale, string> = {
  cs: '🇨🇿',
  en: '🇬🇧',
  de: '🇩🇪',
  fr: '🇫🇷',
};

/** Prefix cesty pro daný jazyk ('' pro CS, '/en', '/de'). */
export const localePrefix = (l: Locale): string => (l === DEFAULT_LOCALE ? '' : `/${l}`);

/** Připojí jazykový prefix na absolutní cestu ('/hry' -> '/en/hry'). */
export function localizePath(l: Locale, path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  const plna = localePrefix(l) + p;
  // Koncové lomítko se dřív naopak ořezávalo. Web se ale staví s
  // `build.format: 'directory'`, takže kanonická adresa je `/hry/slug/` a na
  // adresu bez lomítka server odpoví přesměrováním. Na stránce platformy tak
  // vedlo 167 ze 169 odkazů na 301 a Googlu to podle Search Console žralo
  // 28 % všech požadavků — na webu, kde měl v říjnu 2026 příděl kolem tří
  // stránek denně.
  return plna.endsWith('/') ? plna : `${plna}/`;
}

/** Sekce webu, které už mají EN/DE varianty. Postupně přibývají (Fáze B).
 *  Root cesta sekce ('/', '/platformy', '/hry', …). */
export const LOCALIZED_SECTIONS = new Set<string>([
  '/', '/podporit', '/kontakt', '/platformy', '/studia', '/hry', '/hardware', '/o-projektu',
  '/zmeny', '/serie', '/ochrana-udaju', '/zanry',
]);

/** Root sekce z cesty: '/platformy/game-boy' -> '/platformy', '/' -> '/'. */
function sectionRoot(path: string): string {
  const seg = path.split('/').filter(Boolean)[0];
  return seg ? `/${seg}` : '/';
}

/** Koncové lomítko na každý vnitřní odkaz.
 *
 *  Web se staví s `build.format: 'directory'`, takže kanonická adresa je
 *  `/hry/slug/`. Odkaz bez lomítka na ni server odpoví přesměrováním. Na
 *  stránce platformy takhle vedlo 167 ze 169 odkazů na 301 a Googlu to podle
 *  Search Console žralo 28 % všech požadavků — na webu, kde měl v říjnu 2026
 *  příděl kolem tří stránek denně. Doplňuje se proto centrálně tady. */
function sLomitkem(path: string): string {
  if (path.endsWith('/')) return path;
  // kotva a dotaz musí zůstat až za lomítkem
  const i = path.search(/[?#]/);
  if (i === -1) return `${path}/`;
  return `${path.slice(0, i)}/${path.slice(i)}`;
}

/** Odkaz respektující, zda cílová sekce už má překlad: pokud ano, lokalizuje,
 *  jinak vede na českou verzi (aby nevznikaly 404 před dokončením překladů). */
export function navHref(l: Locale, path: string): string {
  const root = path === '/' ? '/' : sectionRoot(path);
  return sLomitkem(LOCALIZED_SECTIONS.has(root) ? localizePath(l, path) : path);
}

/** Zjistí jazyk z URL cesty. */
export function localeFromPath(pathname: string): Locale {
  const seg = pathname.split('/').filter(Boolean)[0];
  return (LOCALES as readonly string[]).includes(seg) ? (seg as Locale) : DEFAULT_LOCALE;
}

/** UI řetězce. Klíč -> překlad podle jazyka. */
type Dict = Record<string, Record<Locale, string>>;
const UI: Dict = {
  'nav.home': { cs: 'Domů', en: 'Home', de: 'Start', fr: 'Accueil' },

  // Titulek úvodní stránky. Dřív tu bylo holé „RetroWeb", tedy osm znaků,
  // ze kterých nikdo nepozná, o čem web je — Bing to v listopadu 2026 označil
  // za příliš krátký název. Titulek je první věc, kterou vyhledávač i člověk
  // ve výsledcích vidí, takže má říct téma, ne jen značku. Cíl je 50–60 znaků,
  // nad to si to vyhledávače useknou.
  'home.title': {
    cs: 'RetroWeb — retro hry a herní konzole od Atari po dnešek',
    en: 'RetroWeb — retro games and consoles from Atari to today',
    de: 'RetroWeb — Retro-Spiele und Konsolen von Atari bis heute',
    fr: 'RetroWeb — jeux et consoles rétro, d\'Atari à aujourd\'hui',
  },
  'games.title': {
    cs: 'Všechny retro hry — katalog napříč platformami',
    en: 'All retro games — catalogue across every platform',
    de: 'Alle Retro-Spiele — Katalog über alle Plattformen',
    fr: 'Tous les jeux rétro — catalogue toutes plateformes',
  },
  'platforms.title': {
    cs: 'Herní platformy — konzole, handheldy a domácí počítače',
    en: 'Gaming platforms — consoles, handhelds and home computers',
    de: 'Spieleplattformen — Konsolen, Handhelds und Heimcomputer',
    fr: 'Plateformes de jeu — consoles, portables et ordinateurs',
  },
  'series.seoTitle': {
    cs: 'Herní série — Mario, Zelda, Final Fantasy a další',
    en: 'Game series — Mario, Zelda, Final Fantasy and more',
    de: 'Spielereihen — Mario, Zelda, Final Fantasy und mehr',
    fr: 'Séries de jeux — Mario, Zelda, Final Fantasy et plus',
  },
  'studios.seoTitle': {
    cs: 'Herní studia — historie a hry legendárních vývojářů',
    en: 'Game studios — history and games of legendary developers',
    de: 'Spielestudios — Geschichte und Spiele legendärer Entwickler',
    fr: 'Studios de jeux — histoire et jeux des développeurs légendaires',
  },
  // Přípony titulků detailních stránek, viz src/lib/titulky.ts.
  'title.platform': {
    cs: 'historie a nejlepší hry',
    en: 'history and best games',
    de: 'Geschichte und beste Spiele',
    fr: 'histoire et meilleurs jeux',
  },
  'title.series': {
    cs: 'všechny díly série',
    en: 'every game in the series',
    de: 'alle Teile der Reihe',
    fr: 'tous les jeux de la série',
  },
  'title.genre': {
    cs: 'nejlepší hry žánru od počátků po dnešek',
    en: 'the best games, from the beginnings to today',
    de: 'die besten Spiele, von den Anfängen bis heute',
    fr: 'les meilleurs jeux, des débuts à aujourd’hui',
  },
  'genres.title': {
    cs: 'Herní žánry — co si zahrát od počátků po dnešek',
    en: 'Game genres — what to play, from the beginnings to today',
    de: 'Spielegenres — was spielen, von den Anfängen bis heute',
    fr: 'Genres de jeux — quoi jouer, des débuts à aujourd\'hui',
  },
  'footer.changelog': { cs: 'Co je nového', en: "What's new", de: 'Was ist neu', fr: 'Quoi de neuf' },
  'nav.platforms': { cs: 'Platformy', en: 'Platforms', de: 'Plattformen', fr: 'Plateformes' },
  'nav.games': { cs: 'Hry', en: 'Games', de: 'Spiele', fr: 'Jeux' },
  'nav.studios': { cs: 'Studia', en: 'Studios', de: 'Studios', fr: 'Studios' },
  'nav.series': { cs: 'Série', en: 'Series', de: 'Reihen', fr: 'Séries' },
  'nav.genres': { cs: 'Žánry', en: 'Genres', de: 'Genres', fr: 'Genres' },

  // --- souhlas a ochrana údajů ---
  'souhlas.nadpis': {
    cs: 'Měření návštěvnosti',
    en: 'Analytics',
    de: 'Besuchsmessung',
    fr: 'Mesure d’audience',
  },
  'souhlas.text': {
    cs: 'Rád bych věděl, které stránky lidi čtou — pomáhá mi to rozhodnout, co psát dál. Bez souhlasu web funguje úplně stejně a nic se neměří.',
    en: 'I would like to know which pages people read — it helps me decide what to write next. Without consent the site works exactly the same and nothing is measured.',
    de: 'Ich wüsste gern, welche Seiten gelesen werden — das hilft mir zu entscheiden, was ich als Nächstes schreibe. Ohne Zustimmung funktioniert die Seite genauso und es wird nichts gemessen.',
    fr: 'J’aimerais savoir quelles pages sont lues — cela m’aide à décider quoi écrire ensuite. Sans consentement, le site fonctionne exactement pareil et rien n’est mesuré.',
  },
  'souhlas.prijmout': { cs: 'Souhlasím', en: 'Accept', de: 'Zustimmen', fr: 'Accepter' },
  'souhlas.odmitnout': { cs: 'Odmítnout', en: 'Decline', de: 'Ablehnen', fr: 'Refuser' },
  'souhlas.vice': { cs: 'Co se měří a proč', en: 'What is measured and why', de: 'Was gemessen wird und warum', fr: 'Ce qui est mesuré et pourquoi' },
  'souhlas.zmenit': { cs: 'Nastavení soukromí', en: 'Privacy settings', de: 'Datenschutz-Einstellungen', fr: 'Paramètres de confidentialité' },
  'nav.privacy': { cs: 'Ochrana údajů', en: 'Privacy', de: 'Datenschutz', fr: 'Confidentialité' },

  // --- zanrove rozcestniky ---
  'genres.eyebrow': { cs: 'CO SI ZAHRÁT', en: 'WHAT TO PLAY', de: 'WAS SPIELEN', fr: 'QUOI JOUER' },
  'genres.lead': {
    cs: 'Vyber si žánr a projdi si ho od prvních pokusů po dnešek — co ho založilo, co ho změnilo a co z něj stojí za zahrání teď.',
    en: 'Pick a genre and follow it from its first attempts to today — what started it, what changed it and what is worth playing now.',
    de: 'Wähle ein Genre und verfolge es von den ersten Versuchen bis heute — was es begründet hat, was es verändert hat und was sich jetzt lohnt.',
    fr: 'Choisissez un genre et suivez-le de ses premiers essais à aujourd\'hui — ce qui l\'a fondé, ce qui l\'a changé et ce qui vaut la peine aujourd\'hui.',
  },
  'genres.count': { cs: 'žánrů', en: 'genres', de: 'Genres', fr: 'genres' },
  'genre.games': { cs: 'her v katalogu', en: 'games in the catalog', de: 'Spiele im Katalog', fr: 'jeux au catalogue' },
  'genre.timeline': { cs: 'Od počátků po dnešek', en: 'From the beginnings to today', de: 'Von den Anfängen bis heute', fr: 'Des débuts à aujourd\'hui' },
  'genre.more': { cs: 'Zobrazit všechny ve výpisu her', en: 'See all in the games list', de: 'Alle in der Spieleliste ansehen', fr: 'Voir tout dans la liste des jeux' },
  'genre.era.pocatky': { cs: 'Počátky (do 1985)', en: 'The beginnings (until 1985)', de: 'Die Anfänge (bis 1985)', fr: 'Les débuts (jusqu\'en 1985)' },
  'genre.era.osmibit': { cs: '8 a 16 bitů (1986–1994)', en: '8- and 16-bit (1986–1994)', de: '8 und 16 Bit (1986–1994)', fr: '8 et 16 bits (1986–1994)' },
  'genre.era.trirozmer': { cs: 'Nástup 3D (1995–2004)', en: 'The arrival of 3D (1995–2004)', de: 'Der Aufbruch in 3D (1995–2004)', fr: 'L\'arrivée de la 3D (1995–2004)' },
  'genre.era.hd': { cs: 'HD generace (2005–2014)', en: 'The HD generation (2005–2014)', de: 'Die HD-Generation (2005–2014)', fr: 'La génération HD (2005–2014)' },
  'genre.era.dnes': { cs: 'Dnešek (2015 a dál)', en: 'Today (2015 onwards)', de: 'Heute (ab 2015)', fr: 'Aujourd\'hui (depuis 2015)' },
  'picks.title': { cs: 'Čím začít', en: 'Where to start', de: 'Womit anfangen', fr: 'Par où commencer' },
  'picks.lead': { cs: 'Když nevíte, co si pustit jako první — tyhle hry platformu vystihují nejlíp.', en: 'If you do not know what to play first — these games define the platform.', de: 'Wenn Sie nicht wissen, womit Sie anfangen sollen — diese Spiele prägen die Plattform.', fr: "Si vous ne savez pas par quoi commencer — ces jeux définissent la plateforme." },
  'zoom.open': { cs: 'Zvětšit obrázek', en: 'Enlarge image', de: 'Bild vergrößern', fr: "Agrandir l'image" },
  'zoom.close': { cs: 'Zavřít', en: 'Close', de: 'Schließen', fr: 'Fermer' },
  'zoom.prev': { cs: 'Předchozí obrázek', en: 'Previous image', de: 'Vorheriges Bild', fr: 'Image précédente' },
  'zoom.next': { cs: 'Další obrázek', en: 'Next image', de: 'Nächstes Bild', fr: 'Image suivante' },
  'nav.magazine': { cs: 'Magazín', en: 'Magazine', de: 'Magazin', fr: 'Magazine' },
  'nav.hardware': { cs: 'Hardware', en: 'Hardware', de: 'Hardware', fr: 'Matériel' },
  'nav.about': { cs: 'O projektu', en: 'About', de: 'Über', fr: 'À propos' },
  'nav.contact': { cs: 'Kontakt & přání', en: 'Contact & wishes', de: 'Kontakt & Wünsche', fr: 'Contact & souhaits' },
  'nav.support': { cs: 'Podpořit web ☕', en: 'Support the site ☕', de: 'Seite unterstützen ☕', fr: 'Soutenir le site ☕' },

  'theme.toggle': { cs: 'Přepnout denní/noční režim', en: 'Toggle day/night mode', de: 'Tag-/Nachtmodus umschalten', fr: 'Basculer mode jour/nuit' },
  'theme.dark': { cs: '🌙 Noční režim', en: '🌙 Dark mode', de: '🌙 Nachtmodus', fr: '🌙 Mode nuit' },
  'theme.light': { cs: '☀️ Denní režim', en: '☀️ Light mode', de: '☀️ Tagmodus', fr: '☀️ Mode jour' },
  'nav.openMenu': { cs: 'Otevřít menu', en: 'Open menu', de: 'Menü öffnen', fr: 'Ouvrir le menu' },
  'nav.closeMenu': { cs: 'Zavřít menu', en: 'Close menu', de: 'Menü schließen', fr: 'Fermer le menu' },
  'nav.language': { cs: 'Jazyk', en: 'Language', de: 'Sprache', fr: 'Langue' },
  'home.jump': { cs: 'Přejít na typ platformy', en: 'Jump to platform type', de: 'Zum Plattformtyp', fr: 'Aller au type de plateforme' },
  'search.placeholder': { cs: 'Hledat…', en: 'Search…', de: 'Suchen…', fr: 'Rechercher…' },
  'search.label': { cs: 'Hledat na webu', en: 'Search the site', de: 'Website durchsuchen', fr: 'Rechercher sur le site' },
  'search.empty': { cs: 'Nic nenalezeno', en: 'Nothing found', de: 'Nichts gefunden', fr: 'Aucun résultat' },
  'search.kind.g': { cs: 'Hra', en: 'Game', de: 'Spiel', fr: 'Jeu' },
  'search.kind.p': { cs: 'Platforma', en: 'Platform', de: 'Plattform', fr: 'Plateforme' },
  'search.kind.r': { cs: 'Série', en: 'Series', de: 'Reihe', fr: 'Série' },
  'search.kind.d': { cs: 'Studio', en: 'Studio', de: 'Studio', fr: 'Studio' },
  'search.results.title': { cs: 'Výsledky hledání', en: 'Search results', de: 'Suchergebnisse', fr: 'Résultats de recherche' },
  'search.results.submit': { cs: 'Hledat', en: 'Search', de: 'Suchen', fr: 'Rechercher' },
  'search.results.count': { cs: 'Nalezeno {n} záznamů pro „{q}“', en: 'Found {n} results for “{q}”', de: '{n} Treffer für „{q}“', fr: '{n} résultats pour « {q} »' },
  'search.results.empty': { cs: 'Nic jsme nenašli. Zkuste kratší dotaz nebo jiné slovo.', en: 'Nothing found. Try a shorter query or a different word.', de: 'Nichts gefunden. Versuchen Sie eine kürzere Anfrage oder ein anderes Wort.', fr: 'Aucun résultat. Essayez une requête plus courte ou un autre mot.' },
  'search.results.short': { cs: 'Zadejte aspoň dvě písmena.', en: 'Type at least two letters.', de: 'Geben Sie mindestens zwei Buchstaben ein.', fr: 'Saisissez au moins deux lettres.' },
  'games.allLetters': { cs: 'Vše', en: 'All', de: 'Alle', fr: 'Tout' },
  'series.jump': { cs: 'Přejít na písmeno', en: 'Jump to letter', de: 'Zum Buchstaben', fr: 'Aller à la lettre' },
  'shot.box': { cs: 'Obal', en: 'Box art', de: 'Verpackung', fr: 'Jaquette' },
  'shot.snap': { cs: 'Ze hry', en: 'In-game', de: 'Aus dem Spiel', fr: 'En jeu' },
  'shot.title': { cs: 'Titulní obrazovka', en: 'Title screen', de: 'Titelbildschirm', fr: 'Écran-titre' },
  'i18n.pending.title': {
    cs: 'Zatím bez překladu',
    en: 'Not translated yet',
    de: 'Noch nicht übersetzt',
    fr: 'Pas encore traduit',
  },
  'i18n.pending.body': {
    cs: 'Tento text je zatím jen v češtině. Na překladu pracujeme, zkuste se sem podívat později.',
    en: 'This text is still only in Czech. We are working on the translation — please check back later.',
    de: 'Dieser Text liegt bisher nur auf Tschechisch vor. Wir arbeiten an der Übersetzung — schauen Sie später wieder vorbei.',
    fr: 'Ce texte n’existe pour l’instant qu’en tchèque. La traduction est en cours — revenez plus tard.',
  },

  'footer.tagline': {
    cs: 'Průvodce světem retro hraní — historie platforem, legendární hry a tipy pro handheldy jako Anbernic RG35XX Pro a R36S nebo Batocera na PC.',
    en: 'A guide to the world of retro gaming — platform history, legendary games and tips for handhelds like the Anbernic RG35XX Pro and R36S or Batocera on PC.',
    de: 'Ein Wegweiser durch die Welt des Retro-Gamings — Plattform-Geschichte, legendäre Spiele und Tipps für Handhelds wie Anbernic RG35XX Pro und R36S oder Batocera am PC.',
    fr: "Un guide du monde du rétrogaming — l'histoire des plateformes, les jeux légendaires et des astuces pour les consoles portables comme l'Anbernic RG35XX Pro et la R36S ou Batocera sur PC.",
  },
  'footer.content': { cs: 'Obsah', en: 'Content', de: 'Inhalt', fr: 'Contenu' },
  'footer.community': { cs: 'Komunita', en: 'Community', de: 'Community', fr: 'Communauté' },
  'footer.aboutLink': { cs: 'O projektu & návod', en: 'About & guide', de: 'Über & Anleitung', fr: 'À propos & guide' },
  'footer.hardwareLink': { cs: 'Hardware & Batocera', en: 'Hardware & Batocera', de: 'Hardware & Batocera', fr: 'Matériel & Batocera' },
  'footer.legal': {
    cs: 'Hry shánějte legálně — vlastní dumpy kazet a disků, nebo homebrew a freeware 🆓. Web žádné ROM soubory nenabízí.',
    en: 'Get games legally — your own cartridge/disc dumps, or homebrew and freeware 🆓. This site offers no ROM files.',
    de: 'Spiele legal beschaffen — eigene Dumps von Modulen/Discs oder Homebrew und Freeware 🆓. Diese Seite bietet keine ROM-Dateien an.',
    fr: "Procurez-vous les jeux légalement — vos propres dumps de cartouches et disques, ou du homebrew et des freewares 🆓. Ce site ne propose aucun fichier ROM.",
  },
  'footer.built': { cs: 'postaveno s Astro', en: 'built with Astro', de: 'erstellt mit Astro', fr: 'conçu avec Astro' },
  'footer.data': { cs: 'Data: vlastní kurátorské podklady', en: 'Data: own curated sources', de: 'Daten: eigene kuratierte Quellen', fr: 'Données : sources sélectionnées maison' },

  'games.count': { cs: 'her', en: 'games', de: 'Spiele', fr: 'jeux' },
  'platforms.count': { cs: 'platforem', en: 'platforms', de: 'Plattformen', fr: 'plateformes' },

  // detail platformy / společné
  'detail.history': { cs: 'Historie & kontext', en: 'History & context', de: 'Geschichte & Kontext', fr: 'Histoire & contexte' },
  'detail.recommended': { cs: 'Hry na platformě', en: 'Games on this platform', de: 'Spiele auf dieser Plattform', fr: 'Jeux sur cette plateforme' },
  'detail.withComment': { cs: 's komentářem', en: 'with commentary', de: 'mit Kommentar', fr: 'avec commentaire' },
  'detail.year': { cs: 'Rok', en: 'Year', de: 'Jahr', fr: 'Année' },
  'filter.allGenres': { cs: 'Všechny žánry', en: 'All genres', de: 'Alle Genres', fr: 'Tous les genres' },
  'filter.emptyGenre': { cs: 'Žádná hra v tomto žánru.', en: 'No game in this genre.', de: 'Kein Spiel in diesem Genre.', fr: 'Aucun jeu dans ce genre.' },
  'pager.prevPlatform': { cs: '← Předchozí platforma', en: '← Previous platform', de: '← Vorherige Plattform', fr: '← Plateforme précédente' },
  'pager.nextPlatform': { cs: 'Další platforma →', en: 'Next platform →', de: 'Nächste Plattform →', fr: 'Plateforme suivante →' },
  'pager.morePlatforms': { cs: 'Další platformy', en: 'More platforms', de: 'Weitere Plattformen', fr: 'Plus de plateformes' },
  'suggest.sub': { cs: 'Napiš mi ji — kurátorský výběr pořád rozšiřuju.', en: 'Tell me — I keep expanding the curated selection.', de: 'Schreib mir — ich erweitere die Auswahl laufend.', fr: "Dites-le-moi — j'enrichis sans cesse la sélection." },
  'suggest.btn': { cs: '💡 Navrhnout hru', en: '💡 Suggest a game', de: '💡 Spiel vorschlagen', fr: '💡 Proposer un jeu' },
  'crumbs.games': { cs: 'Hry', en: 'Games', de: 'Spiele', fr: 'Jeux' },

  // série
  'series.title': { cs: 'Herní série', en: 'Game series', de: 'Spielereihen', fr: 'Séries de jeux' },
  'series.eyebrow': { cs: 'Značky', en: 'Franchises', de: 'Marken', fr: 'Franchises' },
  'series.lead': {
    cs: 'Velké herní značky napříč platformami a generacemi — od prvního dílu po ten poslední.',
    en: 'The big game franchises across platforms and generations — from the first entry to the latest.',
    de: 'Die großen Spielemarken über Plattformen und Generationen hinweg — vom ersten bis zum jüngsten Teil.',
    fr: 'Les grandes franchises du jeu, toutes plateformes et générations confondues — du premier au dernier épisode.',
  },
  'series.inCatalog': { cs: 'her v katalogu', en: 'games in the catalog', de: 'Spiele im Katalog', fr: 'jeux au catalogue' },
  'series.titles': { cs: 'titulů v katalogu', en: 'titles in the catalog', de: 'Titel im Katalog', fr: 'titres au catalogue' },
  'series.versions': { cs: 'verzí napříč platformami', en: 'versions across platforms', de: 'Fassungen über Plattformen', fr: 'versions toutes plateformes' },
  'series.games': { cs: 'Díly série', en: 'Entries in the series', de: 'Teile der Reihe', fr: 'Épisodes de la série' },
  'game.sameSeries': { cs: 'Ze stejné série', en: 'From the same series', de: 'Aus derselben Reihe', fr: 'De la même série' },
  'game.alsoOn': { cs: 'Tentýž titul jinde', en: 'The same title elsewhere', de: 'Derselbe Titel woanders', fr: 'Le même titre ailleurs' },
  'series.partOf': { cs: 'Součást série', en: 'Part of the series', de: 'Teil der Reihe', fr: 'Fait partie de la série' },
  'game.dlc': { cs: 'Významná rozšíření', en: 'Major expansions', de: 'Wichtige Erweiterungen', fr: 'Extensions majeures' },
  'game.dlcUvod': {
    cs: 'Jen to, co ke hře přidalo podstatný obsah — kosmetiku a balíčky tu nenajdete.',
    en: 'Only what added substantial content — no cosmetics or bundles here.',
    de: 'Nur was wirklich Inhalt hinzugefügt hat — keine Kosmetik, keine Bundles.',
    fr: "Uniquement ce qui a apporté du contenu substantiel — ni cosmétiques ni bundles.",
  },

  // studia
  'studios.title': { cs: 'Herní studia', en: 'Game studios', de: 'Spiele-Studios', fr: 'Studios de jeux' },
  'studios.eyebrow': { cs: 'Tvůrci', en: 'Creators', de: 'Macher', fr: 'Créateurs' },
  'studios.lead': {
    cs: 'Kdo stál za klasikami. Profily studií, jejich historie, proměny a hry, které tu máme.',
    en: 'Who was behind the classics. Studio profiles, their history, transformations and the games we have here.',
    de: 'Wer hinter den Klassikern stand. Studio-Profile, ihre Geschichte, Wandlungen und die Spiele, die wir hier haben.',
    fr: "Qui se cache derrière les classiques. Profils des studios, leur histoire, leurs mutations et les jeux que nous avons ici.",
  },
  'studio.eyebrow': { cs: 'Herní studio', en: 'Game studio', de: 'Spiele-Studio', fr: 'Studio de jeux' },
  'studio.inCatalog': { cs: 'her v katalogu', en: 'games in the catalogue', de: 'Spiele im Katalog', fr: 'jeux au catalogue' },
  'studio.gamesOf': { cs: 'Hry studia', en: 'Games by the studio', de: 'Spiele des Studios', fr: 'Jeux du studio' },

  // hardware
  'hw.title': { cs: 'Hardware & emulace', en: 'Hardware & emulation', de: 'Hardware & Emulation', fr: 'Matériel & émulation' },
  'hw.eyebrow': { cs: 'Na čem hrát', en: 'What to play on', de: 'Worauf spielen', fr: 'Sur quoi jouer' },
  'hw.lead': {
    cs: 'Handheldy, jednodeskové počítače, PC i mobil — na čem všem se dá rozjet retro a jak na to.',
    en: 'Handhelds, single-board computers, PC and mobile — everything you can run retro on and how to do it.',
    de: 'Handhelds, Einplatinencomputer, PC und Handy — worauf sich Retro betreiben lässt und wie.',
    fr: "Consoles portables, ordinateurs monocartes, PC et mobile — tout ce sur quoi faire tourner le rétro et comment s'y prendre.",
  },
  'hw.specs': { cs: 'Parametry', en: 'Specs', de: 'Technische Daten', fr: 'Caractéristiques' },
  'hw.canPlay': { cs: 'Co utáhne', en: 'What it runs', de: 'Was es packt', fr: 'Ce qu\'il fait tourner' },
  'hw.toc': { cs: 'V tomto průvodci', en: 'In this guide', de: 'In diesem Guide', fr: 'Dans ce guide' },
  'hw.options': { cs: 'Rychlé tipy', en: 'Quick tips', de: 'Schnelle Tipps', fr: 'Astuces rapides' },
  'hw.more': { cs: 'Další průvodci', en: 'More guides', de: 'Weitere Guides', fr: 'Plus de guides' },

  // --- kde zarizeni sehnat ---
  'hw.kdeSehnat': { cs: 'Kde ho sehnat', en: 'Where to get one', de: 'Wo es zu bekommen ist', fr: 'Où le trouver' },
  'hw.kdeSehnatUvod': {
    cs: 'Odkazy vedou na vyhledávání, ne na jednu konkrétní nabídku — u těchhle zařízení se nabídky protáčejí každých pár měsíců a napevno zadaná adresa by brzy vedla nikam.',
    en: 'The links go to a search rather than one specific listing — listings for these devices rotate every few months, and a fixed link would soon lead nowhere.',
    de: 'Die Links führen zu einer Suche statt zu einem bestimmten Angebot — Angebote für diese Geräte wechseln alle paar Monate, und ein fester Link würde bald ins Leere führen.',
    fr: 'Les liens mènent à une recherche plutôt qu’à une offre précise — les offres de ces appareils changent tous les quelques mois et un lien fixe ne mènerait bientôt plus nulle part.',
  },
  'hw.clo': {
    cs: 'Při nákupu z Číny počítej s DPH a případným clem — u zásilek nad 150 € se platí obojí a bývá k tomu poplatek dopravce. Někteří prodejci posílají z evropského skladu, což tohle řeší.',
    en: 'Buying from China means VAT and possibly customs duty — over €150 you pay both, usually plus a carrier handling fee. Some sellers ship from an EU warehouse, which avoids this.',
    de: 'Beim Kauf aus China kommen Einfuhrumsatzsteuer und eventuell Zoll dazu — ab 150 € beides, meist zuzüglich einer Gebühr des Versanddienstleisters. Manche Händler versenden aus einem EU-Lager, was das umgeht.',
    fr: 'Acheter en Chine implique la TVA et parfois des droits de douane — au-delà de 150 €, les deux s’appliquent, généralement avec des frais de dossier du transporteur. Certains vendeurs expédient depuis un entrepôt européen, ce qui l’évite.',
  },
  'hw.partnerske': {
    cs: 'Některé odkazy výše jsou partnerské. Když přes ně něco koupíš, obchod mi pošle malou provizi — ty nezaplatíš nic navíc a na to, co tady o zařízení píšu, to nemá vliv.',
    en: 'Some links above are affiliate links. If you buy through them, the shop sends me a small commission — you pay nothing extra, and it does not change what I write about the device.',
    de: 'Einige Links oben sind Partnerlinks. Kaufst du darüber, erhalte ich eine kleine Provision — für dich kostet es nichts extra, und auf das, was ich über das Gerät schreibe, hat es keinen Einfluss.',
    fr: 'Certains liens ci-dessus sont des liens affiliés. Si vous achetez par leur intermédiaire, la boutique me verse une petite commission — cela ne vous coûte rien de plus et ne change rien à ce que j’écris sur l’appareil.',
  },
  'hwlvl.ok': { cs: 'Plynule', en: 'Smoothly', de: 'Flüssig', fr: 'Sans accroc' },
  'hwlvl.most': { cs: 'Většinou', en: 'Mostly', de: 'Meistens', fr: 'La plupart' },
  'hwlvl.some': { cs: 'Vybrané tituly', en: 'Select titles', de: 'Ausgewählte Titel', fr: 'Titres sélectionnés' },

  // katalog her — filtr
  'games.eyebrow': { cs: 'Herní katalog', en: 'Game catalogue', de: 'Spielekatalog', fr: 'Catalogue de jeux' },
  'games.search': { cs: '🔍 Hledat hru…', en: '🔍 Search a game…', de: '🔍 Spiel suchen…', fr: '🔍 Rechercher un jeu…' },
  'games.allPlatforms': { cs: 'Všechny platformy', en: 'All platforms', de: 'Alle Plattformen', fr: 'Toutes les plateformes' },
  'games.multiplayer': { cs: '👥 Pro více hráčů', en: '👥 Multiplayer', de: '👥 Mehrspieler', fr: '👥 Multijoueur' },
  'games.commented': { cs: '📝 S komentářem', en: '📝 With commentary', de: '📝 Mit Kommentar', fr: '📝 Avec commentaire' },
  'games.empty': { cs: 'Nic nenalezeno — zkus uvolnit filtry.', en: 'Nothing found — try relaxing the filters.', de: 'Nichts gefunden — lockere die Filter.', fr: 'Aucun résultat — essayez d\'assouplir les filtres.' },
  'games.loading': { cs: 'Načítám další hry…', en: 'Loading more games…', de: 'Weitere Spiele werden geladen…', fr: 'Chargement d\'autres jeux…' },
  'games.boxart': { cs: 'obal hry', en: 'box art', de: 'Cover', fr: 'jaquette' },
  'games.lead2': { cs: 'Hledej a filtruj.', en: 'Search and filter.', de: 'Suchen und filtern.', fr: 'Recherchez et filtrez.' },

  // příznaky her
  'flag.homebrew': { cs: '🆓 Homebrew', en: '🆓 Homebrew', de: '🆓 Homebrew', fr: '🆓 Homebrew' },
  'flag.mustplay': { cs: '⭐ Must-play', en: '⭐ Must-play', de: '⭐ Must-play', fr: '⭐ Incontournable' },
  'flag.mature': { cs: '🔞 18+', en: '🔞 18+', de: '🔞 18+', fr: '🔞 18+' },
  'flag.puzzle': { cs: '🧩 Logická', en: '🧩 Puzzle', de: '🧩 Logik', fr: '🧩 Réflexion' },

  // detail hry
  'game.prev': { cs: '← Předchozí hra', en: '← Previous game', de: '← Vorheriges Spiel', fr: '← Jeu précédent' },
  'game.next': { cs: 'Další hra →', en: 'Next game →', de: 'Nächstes Spiel →', fr: 'Jeu suivant →' },
  'game.playOnline': { cs: '▶ Zahrát online v prohlížeči', en: '▶ Play online in browser', de: '▶ Online im Browser spielen', fr: '▶ Jouer en ligne dans le navigateur' },
  'game.czech': { cs: '🇨🇿 Čeština do hry — komunitní překlad', en: '🇨🇿 Czech translation — community patch', de: '🇨🇿 Tschechische Übersetzung — Community-Patch', fr: '🇨🇿 Traduction tchèque — patch communautaire' },
  'game.official': { cs: '🔗 Oficiální stránka — kde hru legálně získat', en: '🔗 Official site — where to get it legally', de: '🔗 Offizielle Seite — wo man es legal bekommt', fr: '🔗 Site officiel — où se le procurer légalement' },
  'game.kdeKoupit': { cs: 'Kde ji koupit', en: 'Where to buy it', de: 'Wo man es kaufen kann', fr: 'Où l’acheter' },
  'game.kdeKoupitUvod': {
    cs: 'Odkaz vede na stránku hry v obchodě GOG.',
    en: 'The link goes to the game’s page on GOG.',
    de: 'Der Link führt zur Seite des Spiels bei GOG.',
    fr: 'Le lien mène à la page du jeu sur GOG.',
  },
  'game.partnerske': {
    cs: 'Odkaz výše je partnerský. Když přes něj hru koupíš, obchod mi pošle malou provizi — ty nezaplatíš nic navíc a na to, co tady o hře píšu, to nemá vliv.',
    en: 'The link above is an affiliate link. If you buy through it, the shop sends me a small commission — you pay nothing extra, and it does not change what I write about the game.',
    de: 'Der Link oben ist ein Partnerlink. Kaufst du darüber, erhalte ich eine kleine Provision — für dich kostet es nichts extra, und auf das, was ich über das Spiel schreibe, hat es keinen Einfluss.',
    fr: 'Le lien ci-dessus est un lien affilié. Si vous achetez par son intermédiaire, la boutique me verse une petite commission — cela ne vous coûte rien de plus et ne change rien à ce que j’écris sur le jeu.',
  },
  'game.moreFrom': { cs: 'Další z', en: 'More from', de: 'Mehr von', fr: 'Plus de' },
  'game.all': { cs: 'všech', en: 'all', de: 'alle', fr: 'tous' },

  // žánrové kategorie
  'genre.platformer': { cs: 'Plošinovky', en: 'Platformers', de: 'Jump ’n’ Runs', fr: 'Plateforme' },
  'genre.action': { cs: 'Akční', en: 'Action', de: 'Action', fr: 'Action' },
  'genre.rpg': { cs: 'RPG / JRPG', en: 'RPG / JRPG', de: 'RPG / JRPG', fr: 'RPG / JRPG' },
  'genre.metroidvania': { cs: 'Metroidvanie', en: 'Metroidvania', de: 'Metroidvania', fr: 'Metroidvania' },
  'genre.fighting': { cs: 'Bojovky', en: 'Fighting', de: 'Beat ’em ups', fr: 'Combat' },
  'genre.shooter': { cs: 'Střílečky', en: 'Shooters', de: 'Shooter', fr: 'Tir' },
  'genre.racing': { cs: 'Závodní / auta', en: 'Racing', de: 'Rennspiele', fr: 'Course' },
  'genre.puzzle': { cs: 'Logické', en: 'Puzzle', de: 'Logik', fr: 'Réflexion' },
  'genre.adventure': { cs: 'Adventury', en: 'Adventure', de: 'Adventures', fr: 'Aventure' },
  'genre.strategy': { cs: 'Strategie / Sim', en: 'Strategy / Sim', de: 'Strategie / Sim', fr: 'Stratégie / Sim' },
  'genre.sport': { cs: 'Sport', en: 'Sports', de: 'Sport', fr: 'Sport' },

  // homepage
  'home.eyebrow': { cs: '★ Insert coin · Press start', en: '★ Insert coin · Press start', de: '★ Insert coin · Press start', fr: '★ Insert coin · Press start' },
  'home.h1a': { cs: 'Svět', en: 'The world of', de: 'Die Welt des', fr: 'Le monde du' },
  'home.h1b': { cs: 'retro hraní', en: 'retro gaming', de: 'Retro-Gamings', fr: 'rétrogaming' },
  'home.h1c': { cs: 'na jednom místě', en: 'in one place', de: 'an einem Ort', fr: 'en un seul endroit' },
  'home.lead': {
    cs: 'Od arkádových automatů a osmibitových počítačů přes hry v prohlížeči a na mobilech až po dnešní konzole a virtuální realitu. Historie strojů, jejich nejlepší hry a tipy, kde si je zahrát dnes.',
    en: 'From arcade cabinets and 8-bit computers through browser and mobile games to today\u2019s consoles and virtual reality. The story of the machines, their best games and where to play them now.',
    de: 'Von Spielhallenautomaten und 8-Bit-Rechnern über Browser- und Handyspiele bis zu heutigen Konsolen und Virtual Reality. Die Geschichte der Maschinen, ihre besten Spiele und wo man sie heute spielt.',
    fr: 'Des bornes d\u2019arcade et des ordinateurs 8 bits aux jeux en navigateur et sur mobile, jusqu\u2019aux consoles actuelles et à la réalité virtuelle. L\u2019histoire des machines, leurs meilleurs jeux et où y jouer aujourd\u2019hui.',
  },
  'home.ctaPlatforms': { cs: 'Prozkoumat platformy', en: 'Explore platforms', de: 'Plattformen entdecken', fr: 'Explorer les plateformes' },
  'home.ctaGames': { cs: 'Procházet hry', en: 'Browse games', de: 'Spiele durchsuchen', fr: 'Parcourir les jeux' },
  'home.images': { cs: 'obrázků', en: 'images', de: 'Bilder', fr: 'images' },
  'home.hwEyebrow': { cs: 'Na čem hrát', en: 'What to play on', de: 'Worauf spielen', fr: 'Sur quoi jouer' },
  'home.hwTitle': { cs: 'Hardware & emulace', en: 'Hardware & emulation', de: 'Hardware & Emulation', fr: 'Matériel & émulation' },
  'home.hwAll': { cs: 'Všichni průvodci →', en: 'All guides →', de: 'Alle Guides →', fr: 'Tous les guides →' },
  'home.featEyebrow': { cs: '⭐ Must-play', en: '⭐ Must-play', de: '⭐ Must-play', fr: '⭐ Incontournable' },
  'home.featTitle': { cs: 'Moderní homebrew klenoty', en: 'Modern homebrew gems', de: 'Moderne Homebrew-Perlen', fr: 'Perles homebrew modernes' },
  'home.gamesAll': { cs: 'Všechny hry →', en: 'All games →', de: 'Alle Spiele →', fr: 'Tous les jeux →' },

  // typy platforem (sekce na homepage)
  'type.console.label': { cs: 'Herní konzole', en: 'Game consoles', de: 'Spielkonsolen', fr: 'Consoles de jeux' },
  'type.handheld.label': { cs: 'Kapesní konzole', en: 'Handhelds', de: 'Handhelds', fr: 'Consoles portables' },
// ---- uzivatelsky ucet a znacky u her ----
  'ucet.prihlasit': { cs: 'Přihlásit se', en: 'Sign in', de: 'Anmelden', fr: 'Se connecter' },
  'ucet.odhlasit': { cs: 'Odhlásit se', en: 'Sign out', de: 'Abmelden', fr: 'Se déconnecter' },
  'ucet.email': { cs: 'E-mail', en: 'E-mail', de: 'E-Mail', fr: 'E-mail' },
  'ucet.poslatOdkaz': { cs: 'Poslat přihlašovací odkaz', en: 'Send sign-in link', de: 'Anmeldelink senden', fr: 'Envoyer le lien de connexion' },
  'ucet.odkazOdeslan': { cs: 'Přihlašovací odkaz jsme poslali na', en: 'We sent a sign-in link to', de: 'Wir haben einen Anmeldelink gesendet an', fr: 'Nous avons envoyé un lien de connexion à' },
  'ucet.odkazPokyn': { cs: 'Otevřete e-mail a klepněte na odkaz — vrátí vás sem už přihlášené. Pokud zpráva nedorazila, mrkněte do spamu.', en: 'Open the e-mail and tap the link — it brings you back here signed in. If nothing arrived, check your spam folder.', de: 'Öffnen Sie die E-Mail und tippen Sie auf den Link — er bringt Sie angemeldet hierher zurück. Falls nichts ankam, schauen Sie im Spam-Ordner nach.', fr: 'Ouvrez l’e-mail et cliquez sur le lien — il vous ramènera ici, connecté. Si rien n’est arrivé, vérifiez vos spams.' },
  'ucet.jinyEmail': { cs: 'Použít jiný e-mail', en: 'Use a different e-mail', de: 'Andere E-Mail verwenden', fr: 'Utiliser une autre adresse' },
  'ucet.znovu': { cs: 'Poslat odkaz znovu', en: 'Send the link again', de: 'Link erneut senden', fr: 'Renvoyer le lien' },
  'ucet.prihlasenJako': { cs: 'Přihlášen jako', en: 'Signed in as', de: 'Angemeldet als', fr: 'Connecté en tant que' },
  'ucet.pracuji': { cs: 'Pracuji…', en: 'Working…', de: 'Arbeite…', fr: 'En cours…' },
  'ucet.titulek': { cs: 'Přihlášení', en: 'Sign in', de: 'Anmeldung', fr: 'Connexion' },
  'ucet.lead': { cs: 'Přihlaste se e-mailem — heslo si pamatovat nemusíte. Pošleme vám odkaz, na který jednou klepnete, a zůstanete přihlášení.', en: 'Sign in with your e-mail — no password to remember. We send you a link, you tap it once and stay signed in.', de: 'Melden Sie sich mit Ihrer E-Mail an — kein Passwort nötig. Wir senden Ihnen einen Link, den Sie einmal antippen, und bleiben angemeldet.', fr: 'Connectez-vous par e-mail — aucun mot de passe à retenir. Nous vous envoyons un lien : un clic, et vous restez connecté.' },
  'ucet.kNecemu': { cs: 'K čemu to je', en: 'What it is for', de: 'Wozu das dient', fr: 'À quoi ça sert' },
  'ucet.kNecemuText': { cs: 'U každé hry si můžete označit, že vás zajímá nebo že jste ji hráli. Vznikne z toho seznam na později a hráčský deník — oboje najdete pod svým účtem, rozdělené po platformách.', en: 'On every game you can mark that it interests you or that you have played it. That gives you a list for later and a player diary — both live under your account, split by platform.', de: 'Bei jedem Spiel können Sie markieren, dass es Sie interessiert oder dass Sie es gespielt haben. Daraus entsteht eine Liste für später und ein Spieler-Tagebuch — beides finden Sie in Ihrem Konto, nach Plattform aufgeteilt.', fr: 'Sur chaque jeu, vous pouvez indiquer qu’il vous intéresse ou que vous y avez joué. Cela constitue une liste pour plus tard et un journal de joueur — les deux se trouvent dans votre compte, répartis par plateforme.' },

  'znacka.zajima': { cs: 'Zajímá mě', en: 'Interested', de: 'Interessiert mich', fr: 'Ça m’intéresse' },
  'znacka.hral': { cs: 'Hrál jsem', en: 'Played it', de: 'Gespielt', fr: 'J’y ai joué' },
  'znacka.prihlasSe': { cs: 'Přihlaste se a označte si hru', en: 'Sign in to mark this game', de: 'Melden Sie sich an, um das Spiel zu markieren', fr: 'Connectez-vous pour marquer ce jeu' },

  'seznam.titulek': { cs: 'Můj seznam', en: 'My list', de: 'Meine Liste', fr: 'Ma liste' },
  'seznam.lead': { cs: 'Hry, které jste si označili. Filtrujte podle platformy nebo typu značky, odznačit můžete rovnou tady.', en: 'The games you have marked. Filter by platform or by mark, and unmark right here.', de: 'Die von Ihnen markierten Spiele. Filtern Sie nach Plattform oder Markierung und heben Sie die Markierung gleich hier auf.', fr: 'Les jeux que vous avez marqués. Filtrez par plateforme ou par type de marque, et retirez la marque ici même.' },
  'seznam.vse': { cs: 'Vše', en: 'All', de: 'Alle', fr: 'Tout' },
  'seznam.vsechnyPlatformy': { cs: 'Všechny platformy', en: 'All platforms', de: 'Alle Plattformen', fr: 'Toutes les plateformes' },
  'seznam.hledat': { cs: 'Hledat v seznamu…', en: 'Search the list…', de: 'In der Liste suchen…', fr: 'Rechercher dans la liste…' },
  'seznam.prazdny': { cs: 'Zatím jste si nic neoznačili. Na detailu kterékoli hry najdete tlačítka „Zajímá mě“ a „Hrál jsem“.', en: 'You have not marked anything yet. On any game page you will find the “Interested” and “Played it” buttons.', de: 'Sie haben noch nichts markiert. Auf jeder Spielseite finden Sie die Schaltflächen „Interessiert mich“ und „Gespielt“.', fr: 'Vous n’avez encore rien marqué. Sur la page de chaque jeu, vous trouverez les boutons « Ça m’intéresse » et « J’y ai joué ».' },
  'seznam.nicNenalezeno': { cs: 'Tomuto filtru neodpovídá žádná hra.', en: 'No game matches this filter.', de: 'Kein Spiel entspricht diesem Filter.', fr: 'Aucun jeu ne correspond à ce filtre.' },
  'seznam.pocet': { cs: 'označených her', en: 'marked games', de: 'markierte Spiele', fr: 'jeux marqués' },
  'seznam.odznacit': { cs: 'Odznačit', en: 'Unmark', de: 'Markierung entfernen', fr: 'Retirer' },
  'seznam.vicPlatformy': { cs: 'Po platformách', en: 'By platform', de: 'Nach Plattform', fr: 'Par plateforme' },
  'seznam.vicSeznam': { cs: 'Souvislý seznam', en: 'Flat list', de: 'Fortlaufende Liste', fr: 'Liste continue' },

  'nav.ucet': { cs: 'Můj účet', en: 'My account', de: 'Mein Konto', fr: 'Mon compte' },

// ---- delka hrani ----
  'length.S': { cs: 'Krátká · do ~3 h', en: 'Short · up to ~3 h', de: 'Kurz · bis ~3 Std.', fr: 'Court · jusqu’à ~3 h' },
  'length.M': { cs: 'Střední · ~3–10 h', en: 'Medium · ~3–10 h', de: 'Mittel · ~3–10 Std.', fr: 'Moyen · ~3–10 h' },
  'length.L': { cs: 'Dlouhá · ~10–30 h', en: 'Long · ~10–30 h', de: 'Lang · ~10–30 Std.', fr: 'Long · ~10–30 h' },
  'length.XL': { cs: 'Velmi dlouhá · 30+ h', en: 'Very long · 30+ h', de: 'Sehr lang · 30+ Std.', fr: 'Très long · 30+ h' },
  'length.word.S': { cs: 'Krátká', en: 'Short', de: 'Kurz', fr: 'Court' },
  'length.word.M': { cs: 'Střední', en: 'Medium', de: 'Mittel', fr: 'Moyen' },
  'length.word.L': { cs: 'Dlouhá', en: 'Long', de: 'Lang', fr: 'Long' },
  'length.word.XL': { cs: 'Velmi dlouhá', en: 'Very long', de: 'Sehr lang', fr: 'Très long' },
  'length.approx': { cs: 'cca', en: 'approx.', de: 'ca.', fr: 'env.' },

  'type.computer.label': { cs: 'Počítače', en: 'Computers', de: 'Computer', fr: 'Ordinateurs' },
  'type.arcade.label': { cs: 'Arkády', en: 'Arcades', de: 'Arcades', fr: 'Arcades' },
  'type.vr.label': { cs: 'Virtuální realita', en: 'Virtual reality', de: 'Virtuelle Realität', fr: 'Réalité virtuelle' },
  'type.vr.tag': { cs: 'Headsety od kutilských devadesátek po dnešní samostatné brýle.', en: 'Headsets from the DIY nineties to today’s standalone goggles.', de: 'Headsets von den Bastel-Neunzigern bis zu heutigen Standalone-Brillen.', fr: 'Des casques des années 90 bricoleuses aux lunettes autonomes d’aujourd’hui.' },
  'type.web.label': { cs: 'Web', en: 'Web', de: 'Web', fr: 'Web' },
  'type.web.tag': { cs: 'Flash, Java a HTML5 — hry na jedno kliknutí v prohlížeči.', en: 'Flash, Java and HTML5 — games one click away in the browser.', de: 'Flash, Java und HTML5 — Spiele einen Klick entfernt im Browser.', fr: 'Flash, Java et HTML5 — des jeux à un clic dans le navigateur.' },
  'type.mobile.label': { cs: 'Mobil', en: 'Mobile', de: 'Mobil', fr: 'Mobile' },
  'type.mobile.tag': { cs: 'Hry, které se vešly do telefonu — a předělaly herní trh.', en: 'Games that fit in a phone — and reshaped the industry.', de: 'Spiele, die ins Telefon passten — und den Markt umkrempelten.', fr: 'Des jeux tenant dans un téléphone — et qui ont refaçonné le marché.' },
  'type.fantasy.label': { cs: 'Fantasy konzole', en: 'Fantasy consoles', de: 'Fantasy-Konsolen', fr: 'Consoles fantasy' },
  'type.console.tag': { cs: 'Stroje pod televizi, které definovaly herní generace.', en: 'Machines under the TV that defined gaming generations.', de: 'Geräte unterm Fernseher, die Gaming-Generationen prägten.', fr: 'Des machines sous la télé qui ont défini des générations de jeu.' },
  'type.handheld.tag': { cs: 'Hraní do kapsy — srdce dnešních zařízení jako Anbernic.', en: 'Gaming in your pocket — the heart of today’s devices like Anbernic.', de: 'Gaming für die Tasche — das Herz heutiger Geräte wie Anbernic.', fr: "Le jeu dans la poche — le cœur des appareils actuels comme Anbernic." },
  'type.computer.tag': { cs: 'Od osmibitů domácí éry po dnešní herní PC.', en: 'From 8-bit home machines to today’s gaming PCs.', de: 'Vom 8-Bit-Heimcomputer bis zum heutigen Gaming-PC.', fr: "Des machines 8 bits de l'ère domestique aux PC de jeu actuels." },
  'type.arcade.tag': { cs: 'Herny, mince a nekompromisní obtížnost.', en: 'Arcades, coins and uncompromising difficulty.', de: 'Spielhallen, Münzen und kompromisslose Schwierigkeit.', fr: 'Salles de jeux, pièces et difficulté sans concession.' },
  'type.fantasy.tag': { cs: 'Moderní „virtuální" konzole s nostalgickými limity.', en: 'Modern “virtual” consoles with nostalgic limits.', de: 'Moderne „virtuelle" Konsolen mit nostalgischen Grenzen.', fr: 'Des consoles « virtuelles » modernes aux limites nostalgiques.' },
};

export function t(locale: Locale, key: string): string {
  const e = UI[key];
  if (!e) return key;
  return e[locale] ?? e[DEFAULT_LOCALE];
}
