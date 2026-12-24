/**
 * Odkazy na GOG u PC her.
 *
 * Párování je v `gog_odkazy.json` — vzniká mimo build, aby se při stavbě
 * webu na GOG nechodilo. Klíč kanálu je v `affiliate.ts`.
 */
import { GOG_CHANNEL_ID } from './affiliate';
import odkazy from './gog_odkazy.json';

const PC = new Set(['pc-dos', 'pc-9x', 'pc-modern']);

export interface GogOdkaz {
  obchod: 'GOG';
  url: string;
  partnersky: boolean;
  title: string;
}

const mapa = odkazy as Record<string, { gogSlug: string; title: string }>;

/** Má tahle hra ověřenou, právě prodávanou stránku na GOGu? Jen PC linie. */
export function gogOdkaz(gameSlug: string, platformSlug: string): GogOdkaz | null {
  if (!PC.has(platformSlug)) return null;
  const hit = mapa[gameSlug];
  if (!hit?.gogSlug) return null;

  const kanal = GOG_CHANNEL_ID.trim();
  const url = kanal
    ? `https://af.gog.com/game/${hit.gogSlug}?as=${encodeURIComponent(kanal)}`
    : `https://www.gog.com/en/game/${hit.gogSlug}`;

  return { obchod: 'GOG', url, partnersky: Boolean(kanal), title: hit.title };
}
