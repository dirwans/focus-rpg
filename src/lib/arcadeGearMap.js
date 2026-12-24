import { resolveItemImage } from '../store/gameStore'

const tier = (level) => (level >= 55 ? 'lv55' : level >= 42 ? 'lv42' : level >= 32 ? 'lv32' : 'lv1')
const GRADES = {
  B: ['#38a8ff', [0.22, 0.66, 1]],
  A: ['#b05cff', [0.69, 0.36, 1]],
  S: ['#ffb820', [1, 0.72, 0.13]],
  SS: ['#ff7a2f', [1, 0.48, 0.18]],
  SSS: ['#ff2f7d', [1, 0.2, 0.48]],
}
GRADES.SR = GRADES.SSR = GRADES.UR = GRADES.SSS

const SHOOTS = /launcher|thrower|vulcan|cannon|cerberus|rifle|\bgun\b/i
const CHOPS = /axe|crusher|reaver|cleaver|scythe|hatchet/i

/**
 * Weapon item -> rig weapon id. null = the rig has no moves for it yet (launchers, guns, staffs).
 * From Lv.32 resolveItemImage gives every Arctron melee weapon not called "blade"/"edge" the launcher picture
 * (all Greatswords, Oblivion Axe), so the kind is read from the item's name and only the tier from the picture.
 */
function weaponId(item, player) {
  if (!item) return 'none'
  const m = /lv(\d+)(sword|axe|special)(\d)?\.png/.exec(resolveItemImage(item, player.race, player.job, player.gender) || '')
  if (!m) return null
  if (m[1] === '1') return `sword${m[3] || 1}`
  if (SHOOTS.test(item.name || '')) return null
  return (m[2] === 'axe' || CHOPS.test(item.name || '') ? 'axe' : 'sword') + m[1]
}

function shieldId(item, player) {
  if (!item) return 'none'
  const m = /arctron_shield_([123])/.exec(resolveItemImage(item, player.race, player.job, player.gender) || '')
  return m ? `s${m[1]}` : item.level >= 42 ? 's3' : item.level >= 10 ? 's2' : 's1'
}

/** What the player really has equipped, in rig ids. Returns null when the old sprite must be used instead. */
export function toRigGear(player) {
  const eq = player.equipment || {}
  const weapon = weaponId(eq.weapon, player)
  if (!weapon) return null
  const set = (item) => (item ? tier(item.level || 1) : 'none')
  return {
    helmet: set(eq.helmet), armor: set(eq.armor), pants: set(eq.pants),
    gloves: set(eq.gloves_l || eq.gloves_r), boots: set(eq.boots_l || eq.boots_r),
    mantle: eq.mantle ? 'lv1' : 'none',
    shield: shieldId(eq.shield, player), weapon,
  }
}

export function weaponGrade(item) {
  const g = /\[([A-Z]+)\]/.exec(item?.name || '') || /_(SSS|SSR|SS|SR|UR|S|A|B)$/.exec(item?.id || '')
  return (g && GRADES[g[1]]) || [null, [0.8, 0.88, 1]]
}

const SWORD1_3D = { sword1: 'sword1a', sword2: 'sword1b', sword3: 'sword1c', sword4: 'sword1d' }
const SHIELD_3D = { s1: 'shield1', s2: 'shield32', s3: 'shield55' }
const TIER_3D = (t) => (!t || t === 'none' ? false : t.replace(/^lv/, ''))

/**
 * Maps player equipment into 3D mecha-lab IDs (Warrior only for now).
 * Returns null if the player should fall back to the 2D ArcadeArena / static sprite.
 */
export function toMecha3DGear(player) {
  if (!player) return null
  const race = (player.race || '').toLowerCase()
  const job = (player.job || '').toLowerCase()
  if (race !== 'arctron') return null
  if (['ranger', 'gunner', 'sniper', 'marksman', 'technician', 'specialist', 'engineer', 'mechanist'].some((k) => job.includes(k))) return null
  const g2d = toRigGear(player)
  if (!g2d) return null
  const weapon = SWORD1_3D[g2d.weapon] || g2d.weapon
  const shield = SHIELD_3D[g2d.shield] || false
  return {
    cls: 'warrior',
    helmet: TIER_3D(g2d.helmet),
    armor: TIER_3D(g2d.armor),
    pants: TIER_3D(g2d.pants),
    gloves: TIER_3D(g2d.gloves),
    boots: TIER_3D(g2d.boots),
    weapon: weapon === 'none' ? false : weapon,
    shield,
    rigGear: g2d,
  }
}
