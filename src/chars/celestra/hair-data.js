/* Hair slots a player can pick in the character-create flow: names and colors only, so screens can read them
 * without dragging the whole Celestra body chain (celestra.js, hair.js simulation) into the main bundle. */

/** The hair styles; the first one is the default. A new style = one entry here and one in STYLE in hair.js. */
export const HAIR = [['long', 'Long'], ['short', 'Short'], ['bob', 'Bob'], ['ponytail', 'Ponytail'], ['twin', 'Twin tails'], ['windswept', 'Windswept']]

/** Hair tints the player can dye a style with. */
export const HAIR_COLORS = [['Silver', '#c6cedf'], ['Black', '#3a3c48'], ['Brown', '#8a5f45'], ['Gold', '#e0aa4a'], ['Red', '#c8453f'], ['Pink', '#eda3bd'], ['Purple', '#9a80d8'], ['Blue', '#6fa2e6'], ['Green', '#55a56c']]