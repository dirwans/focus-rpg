/* Lumora Behemoth: the field's own moves (src/arcade-rig/behemoth.js act + cast) replayed tick by tick and turned
 * into bone targets for lumora_behemoth.glb (its own skeleton). The 2D art is a front view: art x = the model's x (art left arm =
 * -X), art y down = -y. Reaching towards the viewer, both hands on the ground, or an arm crossing the chest = +Z. */
import * as THREE from 'three'
import { D, S, C, clamp, lerp, smooth, U, makeFull, makeApplyRoot, makeRig, makeActor, makeEvaluate } from './field-motion.js'
import { makeBossFx } from './behemoth-fx.js'

const EN = window.ArcadeEnemies, BH = window.ArcadeBehemoth
const { def } = await BH.build({ src: 'behemoth' })
const ART_M = 0.0070, K = def.k
export const PX2M = ART_M / K
export const rig = makeRig(PX2M, () => ({ k: K, W: 2350, H: 1530, origin: [1160, 1500], mid: 190 }))
export const applyRoot = makeApplyRoot(PX2M)
export const clips = () => EN.CLIPS.behemoth

const REST = { lx: -455, ly: 268, lh: -138, lk: 0.9, lz: 1, rx: 320, ry: 385, rh: 163, rk: 0.8, rz: 1 }
const FEET = ['FL', 'FR', 'BL', 'BR']
const LOCAL = ['bx', 'by', 'ln', 'bow', 'nod', 'yw', 'op', 'ab', 'tw', 'lg', 'rg', ...Object.keys(REST), ...FEET.flatMap((f) => [f + 'x', f + 'y', f + 'a']), 'walk', 'turn', 'glow', 'beam', 'reach', 'blen', 'swing', 'hooking']
const full = makeFull(LOCAL)

/* ---------- motions ---------- */
const MOVE = { shake: 'Slam both hands', sweep: 'Backhand sweep', hook: 'Hook', rage: 'Rage', ult: 'Lumora beam', turn: 'Turn' }
const LEN = (n) => BH.MOVES[n].len
export const motionList = () => [
  { key: 'idle', label: 'Idle', loop: true },
  { key: 'spawn', label: 'Spawn', len: LEN('spawn') },
  { key: 'walk', label: 'Heavy walk', loop: true },
  { key: 'turn', label: 'Turn', len: LEN('turn'), hold: true },
  ...['shake', 'sweep', 'hook', 'rage', 'ult'].map((n) => ({ key: n, label: MOVE[n], len: LEN(n) })),
  { key: 'hit', label: 'Hit', len: clips().hit.len },
  { key: 'dead', label: 'Dead', len: 165, hold: true },
]
export const PLAY_ALL = [['spawn'], ['idle', 90], ['walk', 140], ['turn'], ['shake'], ['sweep'], ['hook'], ['rage'], ['ult'], ['hit'], ['dead']]

/** the field state behind the frame on screen, for behemoth-fx.js */
let live = null
const rnd = (a, b) => a + Math.random() * (b - a)
/** stage.js leaf() and leafTick(); dust() and markTick() cut down to what the effects draw */
const AIR = {
  leaf(X, z, y, n, v) { for (let i = 0; i < n && this.leaves.length < 90; i++) { const [vx, vy, vz] = v(i); this.leaves.push({ X, z, y, vx, vy, vz, r: rnd(0, 6.28), w: rnd(-0.3, 0.3), s: rnd(20, 40), t: 0, T: rnd(45, 85), g: Math.random() }) } },
  after(f) {
    for (const q of this.leaves) { q.t++; q.X += q.vx; q.y += q.vy; q.z += q.vz; q.vx = q.vx * 0.95 + S(q.t * 0.15 + q.r) * 0.35; q.vz *= 0.94; q.vy = q.vy * 0.93 - 0.55; q.r += q.w; if (q.y < 6) { q.y = 6; q.vx *= 0.6; q.w *= 0.7 } }
    for (const q of [...this.gusts, ...this.slashes, ...this.marks]) q.t++
    this.leaves = this.leaves.filter((q) => q.t < q.T); this.gusts = this.gusts.filter((q) => q.t < 26); this.slashes = this.slashes.filter((q) => q.t < 13); this.marks = this.marks.filter((m) => m.t < m.T + 1)
  },
}

function world(name, set) {
  const { e, st, f, clipPose } = makeActor(name, set, { size: 1, full, soft: [], foe: {} })
  Object.assign(st, { lx: (x) => x, lim: [-1e6, 1e6], zlim: [60, 860], wx: -1600, z: 430, leaves: [], ...AIR, lock: 0, stop: 0, jolt() {}, spawn() {} })
  Object.assign(f, { way: -1, born: name === 'spawn' ? 0 : 1, cd: 1e9, hp: 1, max: 1, sum: 0, d: { off: 0 }, z: 560, size: 1 })
  st.dust = (x, n) => { for (let i = 0; i < n; i++) (f.pf ||= []).push({ X: x + rnd(-150, 150), z: 330 + rnd(-40, 40), y: 40, vx: rnd(-9, 9), vy: rnd(3, 9), s: rnd(140, 260), t: 0, T: rnd(26, 44) }) }
  live = { name, st, f }
  if (BH.MOVES[name] && name !== 'spawn' && name !== 'dead') BH.play(f, name)
  return {
    tick(t) {
      st.T = st.idle = t
      e.pose = clipPose(t)
      if (name === 'walk') f.go = 1
      if (f.mv && f.mv.n !== 'spawn' && f.mv.n !== 'dead') def.mind(st, f)
      const T = f.mv?.t || 0
      def.act(st, f)
      st.after(f)
      const p = { ...e.pose }, turned = f.way > 0
      p.walk = clamp(Math.abs(f.v || 0) / 3, 0, 1)
      p.turn = name === 'turn' ? (turned ? 180 - (p.yw || 0) * 90 : (p.yw || 0) * 90) : 0
      p.glow = f.gl || 0
      const lane = (f.lanes || []).find((l) => T >= l.at - 2 && T <= l.at + 48)
      const k = lane ? (T - lane.at) / 40 : 0
      p.beam = lane ? clamp((k + 0.05) * 9, 0, 1) * clamp((1.25 - k) * 5, 0, 1) : 0
      p.reach = lane ? (900 + 2100 * clamp(k, 0, 1)) * U : p.reach || 0
      // the backhand and the hook are read off the screen, see swingArm
      const strike = ['sweep', 'hook', 'shake'].includes(f.mv?.n) ? f.mv.n : null
      p.swing = strike ? smooth(clamp(Math.min(T / 18, (BH.MOVES[strike].len - T) / 24), 0, 1)) : 0
      p.hooking = strike === 'hook' ? 1 : strike === 'shake' ? 2 : 0 // which arm strikes: left, right, both
      p.x = 0
      return p
    },
  }
}
export const evaluate = makeEvaluate(world, clips)

/** Cracks, rocks, dust, waves, roots and crystals. They stand still on the ground while the boss moves. */
export function effects() { const fx = makeBossFx(() => live, VIEW); return { ...fx, turned: true } }

/* ---------- bones ---------- */
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1)

function setup(m) {
  const b = Object.fromEntries(m.bones.map((x) => [x.o.name, x.o]))
  m.root.updateMatrixWorld(true)
  const at = {}
  for (const n in b) at[n] = b.root.worldToLocal(b[n].getWorldPosition(V()))
  // claw and foot ends: no bone of their own
  return { b, at, fx: coreLight(m.root, b) }
}

/** Two bones from their own root to `goal` (model space), the middle joint pushed towards `pole`. */
function reach(r, up, low, end, goal, pole, stretch = 1) {
  const { b } = r, root = b.root, P = root.worldToLocal(b[up].getWorldPosition(V()))
  const a = r.at[low].clone().sub(r.at[up]), c = end.clone().sub(r.at[low]), s = clamp(goal.distanceTo(P) / (a.length() + c.length()), 1, stretch), l1 = a.length() * s, l2 = c.length() * s
  b[up].scale.setScalar(s) // a strike reaches further than the arm: the whole arm grows, as the field's does
  const dir = goal.clone().sub(P), d = clamp(dir.length(), Math.abs(l1 - l2) * 1.05 + 0.05, (l1 + l2) * 0.999)
  dir.normalize()
  const side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize()
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along))
  const M = P.clone().addScaledVector(dir, along).addScaledVector(side, out), E = P.clone().addScaledVector(dir, d)
  const inRoot = (o) => root.getWorldQuaternion(Q()).invert().multiply(o.getWorldQuaternion(Q()))
  const qu = Q().setFromUnitVectors(a.normalize(), M.clone().sub(P).normalize())
  b[up].quaternion.copy(inRoot(b[up].parent).invert().multiply(qu)); b[up].updateMatrixWorld(true)
  const ql = Q().setFromUnitVectors(c.normalize(), E.sub(M).normalize())
  b[low].quaternion.copy(qu.clone().invert().multiply(ql)); b[low].updateMatrixWorld(true)
  return ql
}

export function poseBones(m, p) {
  const r = m.rig3 ||= setup(m), { b, at } = r
  for (const n in b) { b[n].quaternion.identity(); b[n].scale.set(1, 1, 1) }
  const walk = p.walk || 0, fwd = (ax) => -ax * ART_M // walking, art left is forward
  b.root.quaternion.setFromAxisAngle(Y, (p.turn || 0) * D)
  const by = p.by || 0, bow = p.bow || 0, bx = p.bx || 0
  b.hips.position.set(at.hips.x + bx * ART_M * 0.4 * (1 - walk), at.hips.y - Math.min(2.2, by * ART_M * 0.8 + bow * 0.5), at.hips.z + fwd(bx) * 0.6)
  const pitch = -(p.ln || 0) * D * 1.2 + bow * 16 * D
  b.body.quaternion.setFromAxisAngle(Y, (p.yw || 0) * (45 + 35 * (p.swing || 0)) * D * (p.turn ? 0 : 1)).multiply(Q().setFromAxisAngle(X, pitch))
  b.head.quaternion.setFromAxisAngle(X, (p.nod || 0) * D * 1.5 - pitch * 0.4).multiply(Q().setFromAxisAngle(Z, (p.tw || 0) * 0.1 * D))
  b.body.scale.setScalar(1 + (p.ab || 0) * 0.004 + (p.op || 0) * 0.03)
  b.root.updateMatrixWorld(true)

  for (const id of FEET) {
    const n = id[1] === 'L' ? 'R' : 'L', sd = n === 'L' ? 1 : -1, part = id[0] === 'F' ? 'front' : 'back'
    const end = at[part + 'Foot' + n], goal = end.clone(), ax = p[id + 'x'] || 0
    goal.x += ax * ART_M * (1 - walk)
    goal.z += fwd(ax) * walk * 1.3
    goal.y += Math.max(0, -(p[id + 'y'] || 0)) * ART_M * 1.2
    reach(r, part + 'Upper' + n, part + 'Lower' + n, end, goal, new THREE.Vector3(sd * 0.7, 0.5, part === 'front' ? 0.6 : -0.6))
    // the foot stays flat on the ground
    const foot = b[part + 'Foot' + n]
    foot.quaternion.copy(b.root.getWorldQuaternion(Q()).invert().multiply(foot.parent.getWorldQuaternion(Q())).invert())
    foot.quaternion.multiply(Q().setFromAxisAngle(X, (p[id + 'a'] || 0) * D))
  }
  // art left arm (l*) is the model's -X: its R bones
  for (const [n, q, sd] of [['R', 'l', -1], ['L', 'r', 1]]) {
    const x = p[q + 'x'] ?? REST[q + 'x'], y = p[q + 'y'] ?? REST[q + 'y'], z = p[q + 'z'] || 1, g = clamp(p[q + 'g'] || 0, 0, 1), h = p[q + 'h'] ?? REST[q + 'h']
    const hand = 'hand' + n, W = at[hand].clone()
    W.x += (x - REST[q + 'x']) * ART_M * (1 - g) // hands on the ground: art x is how far forward, not how far apart
    W.y -= (y - REST[q + 'y']) * ART_M * 1.15
    const swung = p.swing || 0
    const lat = W.x * sd
    W.z += g * 3.2 + (z - 1) * 6 + Math.max(0, 3.4 - lat) * 0.9
    W.y = Math.max(1.3, lerp(W.y, 1.6, g))
    const pole = new THREE.Vector3(sd * Math.sign((p[q + 'k'] ?? REST[q + 'k']) || 1), 0, -0.5)
    pole.y = 0.1 - 0.8 * Math.sign((p[q + 'k'] ?? REST[q + 'k']) || 1)
    const back = swung && !p.hooking && q === 'l' ? backhand(b.root.worldToLocal(b['upperArm' + n].getWorldPosition(V())), x, y) : null
    if (back) {
      W.lerp(back.hand, swung); pole.lerp(back.pole, swung).normalize()
    } else if (swung) {
      // hands raised overhead stay a claw's width apart
      const to = swingArm(at['upperArm' + n], lerp(x, 0, smooth(clamp((-y - 150) / 250, 0, 1))), y, z, g)
      // across the chest it swells out in front (and up) of the legs: a smooth function of the pose, never a correction
      const over = smooth(clamp((TUNE.from - (q === 'l' ? -1 : 1) * x) / TUNE.span, 0, 1))
      to.addScaledVector(TOWARDS, TUNE.depth + TUNE.cross * over)
      to.y += TUNE.lift * over * (1 - smooth(clamp((y - 100) / 250, 0, 1))) // but a hand coming down lands on the ground
      W.lerp(to, swung)
      // across the chest the elbow leads in front and low, flung out it trails behind
      const across = smooth(clamp((250 - x) / 500, 0, 1))
      pole.lerp(new THREE.Vector3(sd * 0.35, -0.7, lerp(-0.4, 0.8, q === 'l' ? smooth(clamp((x + 250) / 500, 0, 1)) : across)), swung).normalize()
    }
    const solve = () => reach(r, 'upperArm' + n, 'lowerArm' + n, at[hand], W, pole, 1 + 0.18 * swung)
    const hold = (ql) => {
      // the hand follows the forearm, plus the field's wrist twist, seen from the front
      const want = Q().setFromAxisAngle(Z, -(h - REST[q + 'h']) * D * 0.6).multiply(Q().slerp(ql, 0.35))
      b[hand].quaternion.copy(ql.clone().invert().multiply(want)).slerp(Q(), swung) // swinging, the claws lead on along the forearm
      b[hand].scale.setScalar(1 + (z - 1) * 0.6 * swung)
      if (back) { // the claws lie along the forearm and trail the swing a little
        const line = at[hand].clone().sub(at['lowerArm' + n]).normalize()
        const lag = Q().setFromAxisAngle(Y, back.lag)
        const along = lag.multiply(ql).multiply(Q().setFromUnitVectors(new THREE.Vector3(sd * 1.6, 1.9, 0).normalize(), line))
        b[hand].quaternion.slerpQuaternions(ql.clone().invert().multiply(want), ql.clone().invert().multiply(along), swung)
        return
      }
      const low = smooth(clamp((3.8 - W.y) / 1.8, 0, 1)) * swung
      const art = q === 'l' ? -1 : 1, flung = p.hooking < 0.5 ? smooth(clamp((art * x - 250) / 200, 0, 1)) * swung : 0
      if (flung) { // the arm thrown out in the backhand: claws lead outwards and a little down, as in the art
        const out = SCREEN.clone().multiplyScalar(art).add(new THREE.Vector3(0, -0.35, 0)).normalize()
        b[hand].quaternion.slerp(ql.clone().invert().multiply(Q().setFromUnitVectors(new THREE.Vector3(sd * 1.6, 1.9, 0).normalize(), out)), flung)
      }
      if (low) { // near the ground the claws dig down and forward
        const dig = Q().setFromUnitVectors(new THREE.Vector3(sd * 1.6, 1.9, 0).normalize(), new THREE.Vector3(sd * 0.25, -0.75, 0.6).normalize())
        b[hand].quaternion.slerp(ql.clone().invert().multiply(dig), low)
      }
    }
    hold(solve())
  }

  r.fx(p)
}

/** The backhand: an arc round the shoulder, seen from above. The art's x is how far round it is: wound across the
 *  chest, through straight ahead, to flung out at the side. The elbow leads, and the arm unfolds on the way. */
function backhand(shoulder, x, y) {
  const u = clamp((310 - x) / 850, 0, 1), a = lerp(-48, 64, u) * D, far = lerp(4.3, 5.2, smooth(clamp(u / 0.45, 0, 1)))
  const hand = new THREE.Vector3(shoulder.x - S(a) * far, 5.2 - y * 0.0052, shoulder.z + C(a) * far)
  return { hand, pole: new THREE.Vector3(-C(a), -0.35, -S(a)).normalize(), lag: 0.35 * S(u * Math.PI) }
}

/** The art is a three quarter view and the boss strikes sideways across it, so for a strike the art's plane is the
 *  screen's: art right = SCREEN, art down = down, and the depth (towards the viewer) from the art's own lz. */
const TUNE = { depth: 4.4, cross: 3, lift: 2.4, from: 550, span: 800 }
const VIEW = Math.PI / 5 // how far the workshop turns the boss (enemies-lab.js)
const SCREEN = new THREE.Vector3(C(VIEW), 0, -S(VIEW)), TOWARDS = new THREE.Vector3(S(VIEW), 0, C(VIEW))
function swingArm(shoulder, x, y, z, g) {
  const to = shoulder.clone().addScaledVector(SCREEN, x * 0.0088)
  to.y = Math.max(1.3, shoulder.y - y * 0.0088)
  return to.addScaledVector(TOWARDS, (z - 1) * 5 + g * 1.5)
}

/* ---------- the core light and the Lumora beam ---------- */
function coreLight(model, b) {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(235,255,240,1)'); g.addColorStop(0.3, 'rgba(90,255,160,.7)'); g.addColorStop(1, 'rgba(40,200,110,0)')
  x.fillStyle = g; x.fillRect(0, 0, 64, 64)
  const map = new THREE.CanvasTexture(c), add = { map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }
  const glow = () => new THREE.Sprite(new THREE.SpriteMaterial(add))
  const core = glow(), hit = glow()
  b.body.add(core); core.position.set(0, 2.0, 3.7); b.root.add(hit)
  const beam = new THREE.Group()
  const tubes = [[0.95, 0x40ff8c, 0.3], [0.55, 0x74ffa6, 0.55], [0.22, 0xf4fff2, 0.95]].map(([rad, color, o]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.55, 1, 12, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }))
    t.userData = { rad, o }; beam.add(t); return t
  })
  b.root.add(beam)
  let clock = 0
  return (p) => {
    clock++
    const wob = 1 + 0.07 * S(clock * 0.9) + 0.04 * C(clock * 2.3), gl = p.glow || 0
    core.scale.setScalar((1.6 + gl * 1.4) * wob); core.material.opacity = clamp(gl * 0.45, 0, 0.9)
    const a = p.beam || 0
    beam.visible = hit.visible = a > 0.01
    if (!beam.visible) return
    b.root.updateMatrixWorld(true)
    const from = b.root.worldToLocal(core.getWorldPosition(V())), to = new THREE.Vector3(0, 0.1, 4.5 + (p.reach || 0)), dir = to.clone().sub(from), len = dir.length()
    beam.position.copy(from); beam.quaternion.setFromUnitVectors(Y, dir.normalize())
    for (const t of tubes) { const { rad, o } = t.userData; t.scale.set(rad * wob, len, rad * wob); t.material.opacity = o * a }
    hit.position.copy(to); hit.scale.set(5.5 * wob, 2.6 * wob, 1); hit.material.opacity = a
  }
}
