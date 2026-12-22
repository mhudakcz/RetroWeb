/**
 * Partnerské programy obchodů.
 *
 * Obě hodnoty jsou veřejné — objeví se v odkazech na webu, nejsou to tajné
 * klíče. Prázdný řetězec znamená, že odkaz vede obyčejně a provize z něj
 * neplyne. Až účet schválí, stačí doplnit hodnotu tady; odkazy, označení
 * `rel` i věta o partnerských odkazech se přepnou samy.
 *
 * Kam co patří:
 *
 *   ALIEXPRESS_AFF_SHORT_KEY
 *     AliExpress Portals → účet → tracking / affiliate short key.
 *     Je to krátký kód za `/e/` v odkazu tvaru
 *     `https://s.click.aliexpress.com/e/_xxxxxxxx`, případně hodnota
 *     `aff_short_key` z vygenerovaného deep linku.
 *
 *   GOG_CHANNEL_ID
 *     Adtraction → kanál → Channel ID po schválení programu GOG.
 *     Číselný identifikátor, který se vkládá do
 *     `https://af.gog.com/game/<slug>?as=<channel_id>`.
 */

/** AliExpress Portals `aff_short_key`. Prázdné = dnešní obyčejné hledání. */
export const ALIEXPRESS_AFF_SHORT_KEY = '_c37sKqr0';

/** GOG / Adtraction channel ID. Prázdné = obyčejná stránka produktu na gog.com. */
export const GOG_CHANNEL_ID = '';
