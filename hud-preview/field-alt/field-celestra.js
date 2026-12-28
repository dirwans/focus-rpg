/* A Celestra pilot in Lumora (field-game.html?from=sanctuary): the fight is the field's own, only the bodies are the Celestra Lab's.
 * Served as it is, NOT bundled (the lab names its files from its own address), so three.js comes through the page's importmap. */
import * as THREE from 'three'
import { celestra } from '../celestra-lab/celestra.js'
import { hair } from '../celestra-lab/hair.js'
import { CLASSES } from '../celestra-lab/poses.js'
import { gear, SLOTS } from '../celestra-lab/gear/gear.js'
import { ARMS, wield } from '../celestra-lab/arms.js'
import { weapon } from '../celestra-lab/props.js'
import { makeSculpted } from '../mecha-lab/weapons/sculpted.js'

const AS = { warrior: 'Sentinel', ranger: 'Pathfinder', technician: 'Oracle' }, SET = { Sentinel: 'sentinel55', Pathfinder: 'pathfinder55', Arcanist: 'arcanist55', Oracle: 'oracle32' }
const ARMED = { Sentinel: ['sword32', 'shield1'], Pathfinder: ['bow32'], Oracle: ['staff1a'], Arcanist: [] }
const BOWS = ['bow1', 'bow32', 'bow42', 'bow55']

async function hold(M, group, id) {
  if (!BOWS.includes(id)) return wield(id, M)
  const held = weapon('bow', M, new THREE.Group()), bow = await makeSculpted(id, { from: new URL('../gen3d-test/weapons/try-real/', import.meta.url).href, line: false, glow: 1.15 })
  for (const c of held.group.children) c.visible = false
  bow.rotation.y = -Math.PI / 2; held.group.add(bow); return held
}

/** One Celestra body for a field hero of class cls (warrior/ranger/technician); lead = the pilot's own class may replace it. Set and weapons are the ones picked in the Sanctuary. */
export async function body(cls, own) {
  const name = own || AS[cls], c = CLASSES.find((q) => q.id === name), group = new THREE.Group()
  let look = {}; try { look = JSON.parse(localStorage.getItem('sanctuary-look-' + name)) || {} } catch {}
  const M = await celestra('female'); await M.face(c.face); M.build(c.build)
  const H = hair(c.hair, M, group, c.color), G = await gear(look.set || SET[name], M); G.wear(new Set(SLOTS))
  group.add(M.hero)
  M.hero.traverse((o) => { if (o.isSkinnedMesh && o.geometry.attributes.ink && o.material.type === 'MeshStandardMaterial') G.tuck(o) })
  const carried = [], picked = [look.weapon, look.shield].filter((id) => BOWS.includes(id) || (ARMS[name] || []).includes(id))
  for (const id of picked.length ? picked : ARMED[name]) carried.push(await hold(M, group, id))
  const clip = (n) => { try { return M.bake(name + n) && name + n } catch { return null } }
  const stand = name + '_Stand', run = clip('_Mx_Run') || clip('_Mx_Walk') || stand, taps = ['_Tap1', '_Tap2', '_Tap3', '_Tap4'].map(clip).filter(Boolean), finisher = clip('_Finisher')
  M.play(stand)
  let was = '', tap = 0, moving = 0, last = null
  return {
    group,
    /** s = the hero's slot in the field, mv/f = its running move, dt = seconds. */
    step(s, mv, f, dt) {
      const speed = last && dt ? Math.hypot(s.x - last.x, s.z - last.z) / dt : 0; last = { x: s.x, z: s.z, f, mv: mv?.name }
      moving += (speed - moving) * Math.min(1, dt * 10)
      const attack = mv && !/idle|walk|run|dash|guard|block|hurt|hit|down/i.test(mv.name)
      const want = s.dead ? stand : attack ? 'atk:' + mv.name : moving > 0.6 ? run : stand
      if (want !== was || (attack && f < this.f)) {
        was = want
        if (attack) { const n = /heavy|ult|finish/i.test(mv.name) && finisher ? finisher : taps[tap++ % taps.length] || finisher || stand; const a = M.play(n, 0.08); if (a) { a.reset().play(); a.timeScale = 1.6 } }
        else { const a = M.play(want, 0.2); if (a) a.timeScale = 1 }
      }
      this.f = f
      M.hero.rotation.set(s.dead ? -Math.PI / 2 : 0, 72 * Math.PI / 180, 0, 'YXZ') // faces along the lane, turned a little to the eye; facing left is the mirror image
      M.hero.position.y = s.dead ? 0.15 : 0
      group.updateMatrixWorld(true)
      M.update(dt); for (const w of carried) w.update?.(M.now, M.act?.time ?? 0)
      const air = { speed: Math.min(moving, 3), wind: 0.5, soft: 1 }; H?.update(dt, air); G.update?.(dt, air)
    },
  }
}
