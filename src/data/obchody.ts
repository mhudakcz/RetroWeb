import { ALIEXPRESS_AFF_SHORT_KEY } from './affiliate';

/**
 * Kde zařízení sehnat — partnerské odkazy.
 *
 * Katalog hardwaru jsou skoro samé čínské handheldy, které se v českých
 * obchodech neprodávají. Reálné cesty jsou dvě: AliExpress (pokrývá skoro
 * všechno) a Amazon (hlavně Anbernic a Retroid, pro německé a anglické
 * čtenáře).
 *
 * Partnerská ID jsou zatím prázdná. Dokud jsou, odkazy vedou úplně normálně,
 * jen z nich neplyne provize — čtenář má užitek hned a po registraci se
 * doplní ID na JEDNOM místě. AliExpress klíč je v `affiliate.ts`.
 *
 * Odkazy míří na vyhledávání, ne na konkrétní nabídku. U těchhle zařízení se
 * nabídky protáčejí každých pár měsíců a napevno zadaná adresa by za půl roku
 * vedla na mrtvou stránku. Vyhledávání vydrží.
 */

/** Partnerská ID. Prázdný řetězec = odkaz bez provize. */
export const PARTNER = {
  /**
   * Amazon Associates. Formát je `jmeno-21` pro evropské účty, `jmeno-20`
   * pro americký. Každá země má vlastní účet i vlastní značku.
   */
  amazon: {
    de: '',
    fr: '',
    com: '',
  },
  /**
   * AliExpress Portals. Hodnota žije v `ALIEXPRESS_AFF_SHORT_KEY`
   * (`src/data/affiliate.ts`) — tady se jen čte, ať je klíč na jednom místě.
   */
  ali: ALIEXPRESS_AFF_SHORT_KEY,
};

export interface OdkazNaObchod {
  /** Název obchodu, jak ho uvidí čtenář. */
  obchod: string;
  url: string;
  /** Nese odkaz provizi? Rozhoduje o tom, jestli se musí označit. */
  partnersky: boolean;
}

/** Zařízení, u kterých nákupní odkaz nedává smysl — návody a souhrnná témata. */
const BEZ_ODKAZU = new Set([
  'batocera', 'pc-emulace', 'android', 'ios', 'konzole-emulace', 'romy',
]);

/** Podle předpony ve slugu se pozná výrobce. */
const ZNACKY: { test: RegExp; nazev: string }[] = [
  { test: /^rg\d|^rg35|^rg40|^rg50|^rg28|^rg34|^rg353|^rg405|^rg556/, nazev: 'Anbernic' },
  { test: /^miyoo/, nazev: 'Miyoo' },
  { test: /^powkiddy/, nazev: 'Powkiddy' },
  { test: /^retroid/, nazev: 'Retroid' },
  { test: /^trimui/, nazev: 'TrimUI' },
  { test: /^ayn-/, nazev: 'AYN' },
];

function znacka(slug: string): string | null {
  for (const z of ZNACKY) if (z.test.test(slug)) return z.nazev;
  return null;
}

/** Hledaný výraz: značka + název, bez roku a bez druhu zařízení. */
function hledanyVyraz(slug: string, name: string): string {
  const z = znacka(slug);
  // Značka bývá v názvu už obsažená („Anbernic RG35XX Pro"), pak ji nepřidávám.
  if (z && !name.toLowerCase().includes(z.toLowerCase())) return `${z} ${name}`;
  return name;
}

function aliUrl(vyraz: string): string {
  const s = vyraz.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const zaklad = `https://www.aliexpress.com/w/wholesale-${s}.html`;
  const klic = PARTNER.ali.trim();
  if (!klic) return zaklad;
  // Deep link AliExpress Portals: short key + cílová adresa. I vyhledávací
  // stránka `/w/wholesale-….html` se sem dá předat jako `dl_target_url`.
  return (
    'https://s.click.aliexpress.com/deep_link.htm' +
    `?aff_short_key=${encodeURIComponent(klic)}` +
    `&dl_target_url=${encodeURIComponent(zaklad)}`
  );
}

/** Amazon má pro každou zemi vlastní web i vlastní partnerský účet. */
function amazonUrl(vyraz: string, locale: string): string {
  const domena = locale === 'fr' ? 'fr' : locale === 'en' ? 'com' : 'de';
  const znacka = PARTNER.amazon[domena as keyof typeof PARTNER.amazon];
  const host = domena === 'com' ? 'amazon.com' : `amazon.${domena}`;
  const zaklad = `https://www.${host}/s?k=${encodeURIComponent(vyraz)}`;
  return znacka ? `${zaklad}&tag=${encodeURIComponent(znacka)}` : zaklad;
}

/**
 * Odkazy pro jedno zařízení. Vrací prázdné pole tam, kde se nemá co kupovat,
 * takže volající nemusí nic hlídat.
 */
export function kdeSehnat(slug: string, name: string, locale: string): OdkazNaObchod[] {
  if (BEZ_ODKAZU.has(slug)) return [];

  // Steam Deck a Raspberry Pi mají vlastní oficiální cestu a Valve žádný
  // partnerský program nemá. Odkaz tu je kvůli čtenáři, ne kvůli provizi.
  if (slug === 'steam-deck') {
    return [{ obchod: 'Steam', url: 'https://store.steampowered.com/steamdeck', partnersky: false }];
  }
  if (slug === 'raspberry-pi') {
    return [{ obchod: 'Raspberry Pi', url: 'https://www.raspberrypi.com/products/', partnersky: false }];
  }

  const vyraz = hledanyVyraz(slug, name);
  const odkazy: OdkazNaObchod[] = [
    { obchod: 'AliExpress', url: aliUrl(vyraz), partnersky: Boolean(PARTNER.ali) },
  ];

  // Na Amazonu jsou z téhle party spolehlivě jen Anbernic a Retroid.
  const z = znacka(slug);
  if (z === 'Anbernic' || z === 'Retroid') {
    const domena = locale === 'fr' ? 'fr' : locale === 'en' ? 'com' : 'de';
    odkazy.push({
      obchod: `Amazon`,
      url: amazonUrl(vyraz, locale),
      partnersky: Boolean(PARTNER.amazon[domena as keyof typeof PARTNER.amazon]),
    });
  }

  return odkazy;
}

/** Nese aspoň jeden z odkazů provizi? Podle toho se ukáže označení. */
export function maPartnerske(odkazy: OdkazNaObchod[]): boolean {
  return odkazy.some((o) => o.partnersky);
}
