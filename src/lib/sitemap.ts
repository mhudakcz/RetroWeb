/**
 * Spolecne kusy pro sitemapy, ktere si web generuje sam.
 *
 * Puvodne je delala integrace @astrojs/sitemap. Ta ale pri zapnutem `i18n`
 * slucuje jazykove varianty po svem a z vystupu zmizely anglicke a nemecke
 * adresy, prestoze je filtr propoustel — a zjistit to slo az z hotoveho
 * buildu, tedy po pětačtyřiceti minutach. Sitemapy se proto skladaji rucne,
 * kde je na nich videt, co obsahuji, a da se to overit na vyvojovem serveru.
 */

export const WEB = 'https://retrowebcz.netlify.app';

/**
 * Jazyky, ktere jdou do sitemap. Francouzstina chybi zamerne: z exportu
 * indexovanych stranek k 8. 11. 2026 bylo anglicky 85, nemecky 43, cesky 44
 * a francouzsky 0. Z webu nemizi a hreflang na strankach zustava, jen za ni
 * neplatime ctvrtinou fronty prochazeni.
 */
export const JAZYKY_SITEMAP = ['', '/en', '/de'] as const;

/** Vsechny adresy maji koncove lomitko — web se stavi s `format: 'directory'`
 *  a na adresu bez nej server odpovida presmerovanim. */
const sLomitkem = (u: string) => (u.endsWith('/') ? u : `${u}/`);

export function urlset(cesty: string[]): Response {
  const jedinecne = [...new Set(cesty.map(sLomitkem))];
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...jedinecne.map((u) => `<url><loc>${WEB}${u}</loc></url>`),
    '</urlset>',
  ].join('\n');
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
