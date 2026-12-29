/* Set and weapons per class for the gear preview and the towns. The first four of a list are the weapons of
 * sets 1, 32, 42 and 55, so a new character starts with the first one. Keys: Arctron class ids, Celestra class names. */
export const TIERS = ['1', '32', '42', '55']
const SHIELDS = ['shield1', 'shield32', 'shield42', 'shield55']
const GUNS = ['gun1', 'gun32', 'gun42', 'gun55']
export const LOADOUT = {
  warrior: { weapon: ['sword1a', 'sword32', 'sword42', 'sword55', 'sword1b', 'sword1c', 'sword1d', 'axe32', 'axe42', 'axe55'], shield: SHIELDS },
  ranger: { weapon: [...GUNS, 'launcher32', 'launcher42', 'launcher55'], shield: [] },
  technician: { weapon: GUNS, shield: [] },
  Sentinel: { weapon: ['sword1a', 'sword32', 'sword42', 'sword55', 'sword1b', 'sword1c', 'sword1d', 'axe32', 'axe42', 'axe55'], shield: SHIELDS },
  Pathfinder: { weapon: ['bow1', 'bow32', 'bow42', 'bow55'], shield: [] },
  Oracle: { weapon: ['staff1a', 'staff32', 'staff42', 'staff42', 'staff1b'], shield: [] },
  Arcanist: { weapon: [], shield: [] },
}
/** The weapon and shield that go with a set. */
export const armFor = (key, tier) => {
  const i = TIERS.indexOf(tier), L = LOADOUT[key]
  return { weapon: L?.weapon[i] || '', shield: L?.shield[i] || '' }
}
export const nameOf = (id) => id ? id.replace(/^([a-z]+)(\d+)([a-z]?)$/, (_, k, n, v) => `${k[0].toUpperCase()}${k.slice(1)} ${n}${v.toUpperCase()}`).replace('Gun', 'Rifle') : 'None'
/** The next or previous entry of a list; '' (nothing in hand) is one of the choices. */
export const turn = (list, now, d) => { const all = [...new Set(list), '']; return all[(all.indexOf(now) + d + all.length) % all.length] }
