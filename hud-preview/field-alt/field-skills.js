/* The Berserker skills of hud-preview/skill-lab on the Warrior of the 3D field tester: the lab's motions, effects and numbers (PLACEHOLDER there too), hitting the field's own enemies.
 * The lab files are only imported. Times follow skill-lab.js; the hit areas are simpler here (reach in front of the hero) and the stuck axe of Worldbreaker is not anchored. */
import * as THREE from 'three'
import { axeMotion, MOVES } from '../motion-3d/axe-motion.js'
import { BERSERKER } from '../skill-lab/berserker-data.js'
import { skillFx, LOOK } from '../skill-lab/skill-fx.js'
import { libraryFx } from '../skill-lab/library-fx.js'
import cleave from '../skill-lab/clips/skill-cleave.json'
import reaver from '../skill-lab/clips/skill-reaver.json'
import resolve from '../skill-lab/clips/skill-resolve.json'
import breaker from '../skill-lab/clips/skill-breaker.json'

/* The lab names its textures from its own page ('lib/x.png') or from the project root ('/public/...'). From this page both are not found, so they are renamed while the effects load. */
const TEX = {
  'lib/floor.png': new URL('../skill-lab/lib/floor.png', import.meta.url).href,
  'lib/noise.png': new URL('../skill-lab/lib/noise.png', import.meta.url).href,
  'lib/slash.png': new URL('../skill-lab/lib/slash.png', import.meta.url).href,
  'lib/sprites.png': new URL('../skill-lab/lib/sprites.png', import.meta.url).href,
  '/public/assets/vfx/fx_atlas.webp': '/assets/vfx/fx_atlas.webp',
}
const CLIPS = { cleave, reaver, resolve, breaker }
const SLOT = ['medium', 'back', 'diag', 'special'] // HUD keys 1-4; key 5 stays the old move
const { clamp, lerp, smoothstep } = THREE.MathUtils
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const passive = (k) => BERSERKER.passives.find((p) => p[k])[k]
const LEECH = passive('leech'), TOUGH = passive('tough'), STACK = passive('stack')

export function fieldSkills({ st, slots, layer, PXM, laneZ }) {
  const kits = new Map(), sound = { play: (n, v, r) => window.ArcadeSfx?.play(n, v, r) } // the field's own sounds, so its mute button works too
  const isWarrior = (h) => h?.cls === 'warrior'

  function kit(h) {
    const s = slots.get(h)
    if (!s) return null
    let k = kits.get(h)
    if (k && k.a === s.a) return k
    const a = s.a, A = axeMotion(a.M, a.P)
    for (const d of BERSERKER.skills) { MOVES[d.clip.name] = d.clip.move; A.add(CLIPS[d.clip.name]) }
    const before = new Set(a.S.children)
    THREE.DefaultLoadingManager.setURLModifier((url) => TEX[url] || url)
    const fx = libraryFx(skillFx(a.S))
    THREE.DefaultLoadingManager.setURLModifier(undefined)
    for (const o of a.S.children) if (!before.has(o)) o.traverse((q) => { q.layers.set(layer) })
    const plates = []; let axe = null
    a.P.outer.traverseVisible((o) => { if (o.isMesh && !o.isSkinnedMesh && o.material.side === THREE.BackSide && o.parent.isMesh && !/^(digit|palm)/.test(o.parent.name)) plates.push(o) })
    a.M.guns[a.M.on.weapon]?.traverse((o) => { if (o.isMesh && o.material.side === THREE.BackSide) axe = o })
    fx.dress(plates.filter((o) => o !== axe), axe)
    k = { h, s, a, A, fx, skills: BERSERKER.skills.map((d) => ({ ...d, left: 0, last: 0 })), cur: null, t: 0, plan: null, freeze: 0, rest: 1.5, clock: 0, stacks: 0, hold: 0, turn: 0, blows: new Map(), home: V(), plans: {} }
    kits.set(h, k)
    return k
  }

  /** The path of the axe and the sheet it draws, as prepare() of the lab does it, without the dummies. */
  function prepare(k, d) {
    if (k.plans[d.id]) return k.plans[d.id]
    const { A, a: { M, P } } = k, clip = d.clip.name, n = A.record(clip).length, it = M.guns[M.on.weapon], v = V(), inv = new THREE.Matrix4(), was = P.outer.rotation.y
    P.outer.rotation.y = 0
    A.pose(clip, 0); M.grip.updateWorldMatrix(true, true); inv.copy(M.grip.matrixWorld).invert()
    let top = 0
    it.traverse((o) => { const p = o.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i += 3) top = Math.max(top, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv).y) })
    // positions inside the hero's own space
    const local = (p) => k.a.S.worldToLocal(p)
    const hand = [], tip = [], mid = []
    for (let i = 0; i < n; i++) { A.pose(clip, i / 60); hand.push(local(M.grip.getWorldPosition(V()))); tip.push(local(M.grip.localToWorld(V(0, top, 0)))); mid.push(local(M.bones.Hips.getWorldPosition(V()))) }
    const at = (l, f) => { f = clamp(f, 0, n - 1); const i = Math.min(Math.floor(f), n - 2); return l[i].clone().lerp(l[i + 1], f - i) }
    const turn = (p, c) => Math.atan2(p.z - c.z, p.x - c.x), near = (x) => x - Math.round(x / 2 / Math.PI) * 2 * Math.PI, N = 72
    const parts = d.cuts.map((cut) => {
      const [f0, f1] = cut.cut.map((x) => x * 60), pts = []
      let last = null
      for (let i = 0; i <= N; i++) {
        const u = i / N, f = lerp(f0, f1, u), c = at(mid, f), h = at(hand, f), p = at(tip, f), fade = smoothstep(u, 0, 0.12) * (1 - 0.35 * u), o = h.clone().lerp(p, 0.3)
        if (cut.slam || cut.single) { pts.push({ t: f, o, p: h.clone().lerp(p, 1 + 0.4 * Math.sin(Math.min(1, u * 1.15) * Math.PI)), k: fade, a: 0, c }); continue }
        const far = Math.hypot(p.x - c.x, p.z - c.z), grow = smoothstep(u, 0.05, 0.42) * (1 - smoothstep(u, 0.7, 1)), r = lerp(1, Math.max(1, cut.reach / far), grow)
        let ang = turn(p, c); if (last != null) ang = last + near(ang - last); last = ang
        pts.push({ t: f, o, p: V(c.x + (p.x - c.x) * r, p.y, c.z + (p.z - c.z) * r), k: fade, a: ang, c })
      }
      return { cut, pts, from: cut.slam || cut.single ? at(tip, cut.hit * 60).setY(0) : null, way: Math.sign(pts.at(-1).a - pts[0].a) }
    })
    P.outer.rotation.y = was
    A.pose(null)
    return (k.plans[d.id] = { parts, tip, hand, at, n })
  }

  /* ---------- the field's enemies, seen from the hero ---------- */
  const worldX = (f) => st.fx2w(f.e.x) - (f.way || -1) * (f.d.off || 0)
  /** [metres ahead, metres toward the camera, radius] in the hero's own metres. */
  function place(k, f) {
    const s = k.s, face = k.h.dir ?? 1
    return [(worldX(f) / PXM - s.x) * face / s.s, (laneZ(f.z) - s.z) / s.s, f.d.boss ? 1.9 : 0.45]
  }
  const living = () => st.foes.filter((f) => !f.dead && !f.asleep)
  const inFront = (k, reach) => living().map((f) => { const [x, z, r] = place(k, f); return { f, x, z, d: Math.max(0, Math.hypot(x, z) - r) } }).filter((q) => q.d <= reach && q.x > -0.6).sort((a, b) => a.d - b.d)

  function cast(k, i) {
    const d = k.skills[i]
    if (!d || k.cur || d.left > 0 || k.h.dead) return false
    const near = living().map((f) => ({ f, dx: worldX(f) - st.wx, dz: f.z - st.z })).sort((a, b) => Math.hypot(a.dx, a.dz) - Math.hypot(b.dx, b.dz))[0]
    st.mv = null; st.queue = []; st.next = null
    if (near && Math.sign(near.dx) && Math.sign(near.dx) !== st.dir) st.face(Math.sign(near.dx))
    k.h.dir = st.dir
    if (!d.guard && !inFront(k, d.cuts[0].single ? d.cuts[0].reach : d.cuts.at(-1).reach).length) return false // nothing to hit: no cooldown spent
    k.plan = prepare(k, d); k.cur = d; k.t = 0; d.last = ++k.turn; d.left = d.cooldown * 60; k.energy = 0; k.heal = null; k.pinned = null; k.done = []; k.swung = []; k.home.copy(k.a.P.outer.position)
    k.plan.parts.forEach((p, i) => k.fx.buildSheet(i, p.pts, LOOK[d.look], d.quake ? 34 : p.cut.slam || p.cut.single ? 26 : 19))
    if (d.guard) k.fx.brace(LOOK[d.look]) // colours of the shield
    st.say(d.name.toUpperCase(), d.ultimate ? 'Ultimate' : '')
    st.ui.sync?.()
    return true
  }
  function finish(k) {
    const { fx } = k
    fx.stream(null); fx.shield(null); fx.gather(null); fx.glowAxe(0); fx.ruin(null)
    for (let i = 0; i < 3; i++) fx.sheet(i, null)
    k.cur = k.plan = null; k.rest = 1.2
    k.A.pose(null); k.a.P.outer.position.copy(k.home); k.a.merged?.update()
  }

  /* ---------- hits and passives ---------- */
  const heal = (k, n) => { if (n > 0 && !st.dead) { st.hp = Math.min(st.max, st.hp + n) } }
  /** One hit of a skill on one enemy. */
  function strike(k, part, f) {
    const d = k.cur, cut = part.cut
    if (f.dead) return
    const big = !!(cut.slam || cut.single), base = cut.damage * (1 + (Math.random() * 2 - 1) * (d.spread || 0)), before = f.hp
    st.main = true
    const at = st.screen(f.e.x, -320)
    st.with(f, () => {
      st.blowKey = `${d.id}:${d.cuts.indexOf(cut)}:${d.last}`
      st.wound({ base, big, at })
      st.blowKey = null
      if (!f.dead && !f.d.boss) { f.e.vx = (cut.push || (big ? 1.5 : 1)) * 14 * st.dir; st.enemyPlay(cut.knock ? 'down' : 'hit') }
      f.e.flash = 8
    })
    const real = before - f.hp
    const [x, z] = place(k, f), p = k.fx.at(V(x - 0.2, f.d.boss ? 1.6 : 0.6, z))
    k.fx.hit(p.x, p.y, p.z, big ? 3 : 2, LOOK[d.look], 1); k.fx.sparks(big ? 16 : 9, p.x, p.y, p.z - 40, big ? 36 : 28, LOOK[d.look], 0.4)
    st.shake = Math.max(st.shake, big ? 14 : 7)
    if (cut.single) {
      k.pinned = V(x - 0.24, f.d.boss ? 1.6 : 0.6, z); k.heal = { total: real * d.drain.share, given: 0 }
      k.fx.reave(k.pinned, LOOK[d.look]); sound.play('chop', 1.1, 0.72); sound.play('cutbig', 1, 0.8); sound.play('slam', 1, 0.8); sound.play('quake', 0.6, 1.3)
    } else { sound.play('chop', 0.8); if (!big) sound.play('block', 0.35, 1.5) }
  }

  function step(k) {
    const dt = 1 / 60, { fx } = k
    k.clock += dt
    for (const d of k.skills) if (d.left > 0) d.left--
    if (k.stacks && (k.hold -= dt) <= 0) { k.stacks--; k.hold = STACK.fade }
    const d = k.cur
    if (!d) return
    if (k.freeze > 0) { k.freeze -= dt; return }
    const was = k.t, t = (k.t += dt), f = t * 60, plan = k.plan, tip = plan.at(plan.tip, f), look = LOOK[d.look], hit = (x) => x != null && was < x && t >= x
    if (t > d.charge[0] && t < d.charge[1] && Math.floor(f) % 2 === 0) fx.charge(tip.clone().lerp(plan.at(plan.hand, f), 0.15), look, (t - d.charge[0]) / (d.charge[1] - d.charge[0]))
    if (hit(d.cling)) { fx.cling(tip.clone().lerp(plan.at(plan.hand, f), 0.2), look); sound.play('crystal', 1, 1.5); sound.play('block', 0.5, 2) }
    if (hit(d.leap)) { fx[d.quake ? 'jump' : 'takeoff'](V(), look); sound.play('whoosh', 0.9, d.quake ? 0.8 : 1.25); if (d.quake) sound.play('axeground', 0.6, 0.8) }
    plan.parts.forEach((part, i) => {
      const { cut } = part, u = (t - cut.cut[0]) / (cut.cut[1] - cut.cut[0])
      if (u < 0) return
      if (!k.swung[i]) { k.swung[i] = true; sound.play('swingaxe', 1, cut.slam || cut.single ? 0.8 : 1); if (!cut.slam) sound.play('whoosh', 0.7, 1.7) }
      if (k.done[i] || t < cut.hit) return
      k.done[i] = true; k.freeze = cut.hitstop
      if (d.quake) { fx.impact(part.from); fx.detonate(part.from, cut.reach); st.shake = Math.max(st.shake, 30); sound.play('axeground', 1.2, 0.8); sound.play('chop', 1, 0.6); sound.play('quake', 1.2, 0.8); sound.play('slam', 1.1, 0.65); sound.play('cutbig', 0.8, 0.55) }
      else if (cut.slam) { fx.boom(part.from, look, cut.reach); sound.play('axeground', 1.1); sound.play('quake', 0.9, 1.15); sound.play('slam', 0.9, 0.85) }
      else if (!cut.single) { const c = part.pts[36].c.clone().setY(0.98), g = -82 * part.way; fx.wave(c, look, { r0: 1.7, r1: cut.reach + 1, h: 0.62, from: -g, to: g, life: 21, a: 0.95 }) }
      const list = inFront(k, cut.reach)
      for (const q of cut.single ? list.slice(0, 1) : list) strike(k, part, q.f)
    })
    if (d.drain && k.heal) { // Blood Reaver: the energy runs back and the HP rises while it arrives
      const g = d.drain
      if (hit(g.flow[0])) { sound.play('beam', 0.55, 1.25); sound.play('ultcharge', 0.45, 0.8) }
      if (hit(g.tear)) { fx.tear(k.pinned.clone(), look); sound.play('cut', 1, 0.75); sound.play('swingaxe', 0.9, 0.9); sound.play('chop', 0.5, 1.3) }
      const want = k.heal.total * smoothstep(t, g.heal[0], g.heal[1]); heal(k, want - k.heal.given); k.heal.given = want
      if (hit(g.heal[1])) { fx.arrive(V(), V(0, 1.2, 0), look); sound.play('crystal', 0.9, 0.6); sound.play('quake', 0.45, 1.5); sound.play('whoosh', 0.8, 0.9) }
    }
    if (d.guard) {
      const g = d.guard
      if (hit(g.stamp)) { fx.stamp(V(0.3, 0, 0), look); sound.play('axeground', 0.5, 1.3); sound.play('crystal', 0.7, 0.8); sound.play('beam', 0.35, 0.8) }
      if (hit(g.release)) { k.heal = { total: k.energy * g.share, given: 0 }; fx.release(V(0.3, 0, 0), look); if (k.energy) fx.wind(t * 60); sound.play('whoosh', 1, 0.8); if (k.energy) { sound.play('cutbig', 0.6, 0.7); sound.play('quake', 0.6, 1.2); sound.play('crystal', 0.8, 0.7) } }
      if (hit(g.heal[1])) sound.play('crystal', 0.9, 0.6)
      if (k.heal) { const want = k.heal.total * smoothstep(t, ...g.heal); heal(k, want - k.heal.given); k.heal.given = want }
    }
    if (d.quake) {
      const q = d.quake, cut = d.cuts[0], age = t - cut.hit, axe = plan.at(plan.tip, f).lerp(plan.at(plan.hand, f), 0.17), ch = smoothstep(t, ...q.gather)
      if (hit(q.gather[0])) { sound.play('ultcharge', 1, 0.75); sound.play('beam', 0.4, 0.6) } if (hit(1.1)) sound.play('crystal', 0.6, 0.6)
      fx.gather(t > q.gather[0] && t < q.gather[0] + 1.55 ? (t - q.gather[0]) * 60 : null, ch, V(0.05, 0, 0), axe)
      fx.glowAxe(t < q.gather[0] ? 0 : age < 0 ? 0.85 * smoothstep(t, q.gather[0], 1.3) : Math.max(0, 1 - age / 0.35), axe, V(0, 0.55 * ch, 0))
      if (hit(q.hang)) { fx.cling(axe, look); sound.play('crystal', 1, 1.2) }
      if (t > cut.cut[0] && age < 0) fx.plunge(plan.at(plan.hand, f))
      if (age > 0) fx.ruin(age - 0.01, smoothstep(t, ...q.close), cut.front, cut.reach, [])
      if (hit(q.tear)) { fx.free(plan.parts[0].from); sound.play('axeground', 0.8, 1.2); sound.play('swingaxe', 0.9, 0.8); sound.play('quake', 0.4, 1.4) }
    }
    if (t >= k.A.clips[d.clip.name].length) finish(k)
  }

  /* ---------- into the field ---------- */
  const press = st.press.bind(st), cool = st.cool.bind(st), left = st.left.bind(st), wound = st.wound.bind(st), harm = st.harm.bind(st), heroTick = st.heroTick.bind(st)
  st.press = (name) => {
    const i = SLOT.indexOf(name)
    if (i < 0 || !isWarrior(st.lead)) return press(name)
    st.take(st.lead)
    const k = kit(st.lead)
    return !!k && !st.over && cast(k, i)
  }
  st.cool = (name, h = st.lead) => {
    const i = SLOT.indexOf(name), k = i >= 0 && kits.get(h)
    return k ? k.skills[i].left / (k.skills[i].cooldown * 60) : cool(name, h)
  }
  st.left = (name) => {
    const i = SLOT.indexOf(name), k = i >= 0 && kits.get(st.lead)
    return k ? Math.round(k.skills[i].left) : left(name)
  }
  st.heroTick = () => {
    const k = kits.get(st.me)
    if (k?.cur && !st.dead) { st.mv = null; st.queue = []; st.next = null; st.me.skill = null; st.shake *= 0.86; return } // he stands and swings; the field does not move him
    heroTick()
  }
  st.wound = (o) => {
    const k = kits.get(st.me), f = st.cur
    if (!k || !f || f.dead) return wound(o)
    // Executioner's Rhythm: one stack per blow, however many it strikes; the blow uses the stacks built before it
    const key = st.blowKey || `${st.T}`
    let b = k.blows.get(key)
    if (!b) {
      b = { crit: k.stacks * STACK.crit, fed: 0 }; k.blows.set(key, b); k.hold = STACK.window
      if (k.stacks < STACK.max && ++k.stacks === STACK.max) { k.fx.flare(); sound.play('crystal', 0.5, 0.75) }
      if (k.blows.size > 24) k.blows.delete(k.blows.keys().next().value)
    }
    const crit = Math.random() < b.crit, before = f.hp
    wound(crit ? { ...o, base: o.base * STACK.power, big: true } : o)
    const real = before - f.hp, give = Math.min(real * LEECH.share, LEECH.cap - b.fed) // Battle Hunger
    if (give > 0) { b.fed += give; heal(k, give); sound.play('crystal', 0.3, 1.7); const [x, z] = place(k, f); k.fx.sip(V(x - 0.2, 0.8, z), LEECH.flight * 60) }
  }
  st.harm = (n, f, big) => {
    const k = kits.get(st.me)
    if (!k || st.dead || st.over) return harm(n, f, big)
    const g = k.cur?.guard
    if (g && k.t > g.up && k.t < g.down) { // Iron Resolve: the blow lands on the shaft
      const kept = n * g.block
      k.energy = Math.min(g.max, k.energy + kept * 0.62)
      n -= kept
      st.ui.hit?.({ kind: 'block', text: 'BLOCK!', at: st.screen(st.x, -560) })
      k.fx.parry(V(0.55, 1.1, 0), V(1, 0.1, 0).normalize(), LOOK.iron, !!f?.d?.boss, k.t * 60); k.fx.feed(k.t * 60, !!f?.d?.boss); const big = !!f?.d?.boss; sound.play('block', big ? 1.1 : 0.9, big ? 0.7 : 1); sound.play('chop', big ? 0.9 : 0.45, big ? 0.65 : 1.2); if (big) { sound.play('slam', 0.8, 1); sound.play('quake', 0.5, 1.3) }
    }
    n *= 1 - TOUGH.resist // Unyielding Body
    k.fx.glow('steel', V(0.2, 1.1, 0), 1); sound.play('block', 0.3, 0.55)
    return harm(n, f, big)
  }

  let rise = 0
  return {
    /** The effects of one hero, painted as the lab paints them: bend and glow included. */
    paint(h, R, S, cam) { const k = kits.get(h); if (k && k.a.S === S) k.fx.render(R, S, cam); else R.render(S, cam) },
    /** How far the camera goes up for a high leap (metres). */
    get rise() { return rise },
    /** Once per picture, after the field has posed the heroes. */
    frame(ticks) {
      let up = 0
      for (const h of st.party) {
        if (!isWarrior(h)) continue
        const k = kit(h)
        if (!k) continue
        st.as(h, () => {
          if (!h.tough) { h.tough = true; st.max = Math.round(st.max * (1 + TOUGH.hp)); st.hp = Math.round(st.hp * (1 + TOUGH.hp)) }
          h.dir = st.dir
          if (k.cur && st.dead) finish(k)
          for (let i = 0; i < ticks; i++) step(k)
          // AUTO: the warrior casts by himself when led in AUTO, or when the player leads someone else
          if (!k.cur && !st.dead && !st.over && (st.auto || h !== st.lead) && (k.rest -= ticks / 60) <= 0 && inFront(k, 3).length) {
            const order = k.skills.map((d, i) => ({ d, i })).filter((q) => q.d.left <= 0).sort((a, b) => a.d.last - b.d.last)
            for (const q of order) if (cast(k, q.i)) break
            k.rest = 0.6
          }
        })
        const { a, fx, cur, t, plan } = k
        if (cur?.quake) up = Math.max(up, (plan.at(plan.hand, t * 60).y * k.s.s - 2.2) * 0.6)
        if (cur) { // the lab's motion over the field's own
          const was = a.P.outer.position.clone()
          a.P.outer.rotation.y = 0
          k.A.pose(cur.clip.name, t)
          k.home.copy(was.sub(a.P.outer.position).add(a.P.outer.position))
          a.P.outer.updateMatrixWorld(true)
          for (const id of new Set(Object.values(a.M.on))) a.M.gears[a.M.cls + id]?.update?.()
          a.merged?.update()
        }
        for (let i = 0; i < 3; i++) fx.sheet(i, cur && i < plan.parts.length ? t * 60 : null)
        const chest = V(0, 1.2, 0)
        if (cur?.drain && k.heal && k.pinned) fx.stream((t - cur.drain.flow[0]) * 60, k.pinned, chest)
        if (cur?.guard) fx.shield(t * 60, V(0.1, 0.98, 0), clamp((t - cur.guard.stamp) / 0.34, 0, 1), clamp((t - cur.guard.release) / 0.42, 0, 1), 0.12)
        fx.heat(k.stacks / STACK.max); fx.aura(true, cur ? 0.6 : 1); fx.passives(k.clock * 60, chest); if (ticks) fx.step(ticks / 60)
      }
      rise += (up - rise) * Math.min(1, ticks * 0.15)
    },
    cast: (i) => { const h = st.party.find(isWarrior); let ok = false; st.as(h, () => { const k = kit(h); if (k) ok = cast(k, i) }); return ok },
    kits,
  }
}
