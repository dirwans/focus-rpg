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
import '../celestra-lab/pathfinder-combo.js'
import { finisherFx } from '../celestra-lab/finisher-fx.js'
import { sentinelFx } from '../celestra-lab/sentinel-fx.js'
import { oracleFx } from '../celestra-lab/oracle-fx.js'
import { arcanistFx } from '../celestra-lab/arcanist-fx.js'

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
  // the class's basic attack of the workshop: its motion (Tap 1-4, Finisher) and its own effects (arrows, blade light, bolts, rings)
  const staff = () => carried.find((c) => c.tip)
  const fx = name === 'Pathfinder' ? finisherFx(M, group) : name === 'Sentinel' ? sentinelFx(M, group, { sword: () => carried.find((c) => c.ends)?.ends(), point: () => carried.find((c) => c.point)?.point(), rim: () => carried.find((c) => c.rim)?.rim() })
    : name === 'Oracle' ? oracleFx(M, group, staff) : arcanistFx(M, group)
  // the workshop's practice dummy and floor grid stay in the workshop (hidden by material: the effects switch the objects themselves)
  group.traverse((o) => { if (o.isGridHelper || o.material?.color?.getHex?.() === 0x8a3b42) o.material.visible = false })
  const clip = (n) => { try { M.bake(name + n); return name + n } catch (e) { console.error('[celestra] no motion', name + n, e); return null } }
  const stand = name + '_Stand', run = clip('_Mx_Run') || clip('_Mx_Walk') || stand, TAPS = ['_Tap1', '_Tap2', '_Tap3', '_Tap4', '_Finisher'].map(clip)
  M.play(stand)
  let now = stand, tap = 0, until = 0, moving = 0, last = null, idle = 9
  const go = (n, fade, speed = 1) => { now = n; const a = M.play(n, fade); if (a) { a.setLoop(n === stand || n === run ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true } if (M.act) M.act.timeScale = speed }
  return {
    group,
    get now() { return now },
    /** s = the hero's slot in the field, mv/f = its running move, dt = seconds. */
    step(s, mv, f, dt) {
      const speed = last && dt ? Math.hypot(s.x - last.x, s.z - last.z) / dt : 0
      moving += (speed - moving) * Math.min(1, dt * 10)
      const attack = mv && !s.dead && (mv.hit?.length || mv.fire?.length), fresh = attack && (!last || last.mv !== mv || f < last.f)
      last = { x: s.x, z: s.z, f, mv }; until -= dt; idle += dt
      if (fresh) { // one tap of her combo for each move of the fight, in order; the heavy moves are the Finisher
        if (idle > 1.2) tap = 0
        const i = (mv.big || 1) > 2 ? 4 : tap++ % 4, n = TAPS[i] || stand
        now = ''; M.play(stand, 0); go(n, 0.08); idle = 0
        const len = M.act?.getClip().duration || 1, fit = Math.min(1.8, Math.max(1, len / ((mv.len || 60) / 60)))
        this.fit = fit; until = len / fit
      } else if (s.dead || until <= 0 || (moving > 2.5 && !attack)) {
        const want = !s.dead && moving > 0.6 ? run : stand
        if (want !== now) { go(want, 0.2); until = 0 }
      }
      const attacking = until > 0
      if (M.act && attacking) M.act.timeScale = this.fit * fx.rate(now, M.act.time)
      M.hero.rotation.set(s.dead ? -Math.PI / 2 : 0, 72 * Math.PI / 180, 0, 'YXZ') // faces along the lane, turned a little to the eye; facing left is the mirror image
      M.hero.position.y = s.dead ? 0.15 : 0
      group.updateMatrixWorld(true)
      M.update(dt); for (const w of carried) w.update?.(M.now, M.act?.time ?? 0)
      const air = { speed: Math.min(moving, 3), wind: 0.5, soft: 1 }; H?.update(dt, air); G.update?.(dt, air)
      fx.update(M.now, M.act?.time ?? 0)
    },
  }
}
