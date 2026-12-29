/* KUTHA ARCTRON — kabeh wong 3D. Jagoan: mecha urip (mecha-lab/mecha.js) digambar saben pigura ing kanvas dhewe, banjur ditempel ing papane.
 * NPC lan warga: mecha sing padha dipotret sepisan saka pirang-pirang arah dadi lembar, ben entheng ing HP. */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mecha, BODY, WORN } from '../../src/chars/mecha/mecha.js'
import { ART } from '../../src/chars/mecha/art.js'
import { optUrl } from '../../src/chars/mecha/opt-assets.js'
import { inkWidth, pace } from '../../src/chars/mecha/gear3d.js'
import { NPCS, register, finish, hands, clear } from '../mecha-lab/npcs.js'

const { City, MAP: M, ASP } = window.ArcadeCity, City0 = { load: City.prototype.load, stride: City.prototype.stride, arrive: City.prototype.arrive }
const { lerp, clamp } = THREE.MathUtils, PI = Math.PI
const UNIT = 680 / 1.93 // satuan kutha saben meter: Warrior polos = 680
const BOX = { w: 2.7, up: 2.45, dn: 0.4 }, H = BOX.up + BOX.dn // kothak potret ing meter, tlapak = 0
const PACE = { Walking: 1.5, Running: 4.6 } // m/detik tlapak sing ngidak lemah ing klip (diukur), ben sikil ora mleset
const turn = (a, b, k) => { const d = ((b - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI; return a + d * k }
/** Awak NPC asli saben toko (mecha-lab/npcs.js). */
const BODY_OF = { ware: 'warehouse' }, npcOf = (p) => { const id = BODY_OF[p.id] || p.id; return p.type === 'stall' && NPCS.find((n) => n.id === id && n.def) ? id : null }
const TWOS = 5 // on twos kaya anime: pose anyar saben 5 tik (12 gambar/detik); papan lan kamera tetep alus 60
const SHEETS = ART + 'mecha/people/', live = new URLSearchParams(location.search).has('bake') // arctron-city.html?bake = motret maneh yen gear bengkel owah
/** Lampu kutha mung menehi rona tipis lan rada padhang; ora oleh ngalahake warna asli gear. */
const tint = (L) => { const m = Math.max(...L, 0.01); return L.map((v) => (1 - 0.2 * (1 - v / m)) * (0.97 + 0.1 * Math.min(1, m))) }
const GLOW = 4.4 // rosane lampu kutha ing awak jagoan
const setOf = (id) => (/^(lv|tc|rg)(\d+)$/.exec(id) || [])[2] || false

/** Cahya lampu kutha sing nyenter jagoan, dipilah saka patang sisih (kiwa, tengen, adoh, cedhak), dadi owahe alus nalika mlaku. */
const SIDES = [[-1, 0], [1, 0], [0, 1], [0, -1]]
const lampSides = (x, z, spots) => { const o = SIDES.map(() => [0, 0, 0]); for (const s of spots) SIDES.forEach(([sx, sz], i) => { const f = Math.max(0, s.dx * sx + s.dz * sz) * s.k * 1.5; for (let q = 0; q < 3; q++) o[i][q] += s.c[q] * f }); for (const [lx, lz, r, h, a] of M.LIGHTS) { const dx = lx - x, dz = (lz - z) * 1.1, D = Math.hypot(dx, dz), d = D / (r * 1.15); if (d >= 1) continue; const k = a * (1 - d) ** 1.3 * GLOW / Math.max(D, 160); SIDES.forEach(([sx, sz], i) => { const f = Math.max(0, dx * sx + dz * sz) * k; for (let q = 0; q < 3; q++) o[i][q] += (h[q] - 0.55 * Math.min(...h)) * f }) } return o }

/** Nyicil: nyiapake NPC mung nganggo jatah cilik saben pigura, dadi mlakune ora kesendhat. budget = ms saben pigura. */
let mark = 0; const slice = { budget: 5 }, nextFrame = () => new Promise((r) => { const go = () => { mark = performance.now(); r() }; document.hidden ? setTimeout(go, 16) : requestAnimationFrame(go) })
const rest = () => performance.now() - mark < slice.budget ? null : nextFrame()

/** Studio: siji renderer kanggo jagoan lan potret warga. */
function studio() {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true }); R.debug.checkShaderErrors = !!import.meta.env?.DEV; R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.98; R.setClearColor(0, 0); R.shadowMap.enabled = true; R.setPixelRatio(1)
  const S = new THREE.Scene(); S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.55 // padha karo bengkel, mung luwih dim: lampu utama sing dikurangi, dudu warnane, ben sing putih ora gosong lan set peteng tetep ketok
  const key = new THREE.DirectionalLight(0xfff1e0, 1.3), rim = new THREE.DirectionalLight(0xb8a2ff, 1.6), cool = new THREE.DirectionalLight(0x9ab4ff, 0.8); key.position.set(2.2, 4.5, 3.5); rim.position.set(-3, 2, -3); cool.position.set(-3, 2.5, 2.5)
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2, bottom: -2 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; S.add(key, rim, cool)
  const glow = SIDES.map(([x, z]) => { const l = new THREE.DirectionalLight(0xffffff, 1); l.position.set(x * 3, 1.3, -z * 3); l.color.setRGB(0, 0, 0); S.add(l); return l })
  const cam = new THREE.OrthographicCamera(-BOX.w / 2, BOX.w / 2, BOX.up, -BOX.dn, 0.1, 20)
  return { R, S, glow, cam, /** Kamera ortografik sing ndhingkluk; tlapak jagoan tetep ing garis nol. */ aim(tilt) { cam.position.set(0, Math.sin(tilt) * 8, Math.cos(tilt) * 8); cam.lookAt(0, 0, 0); cam.updateMatrixWorld() }, draw(m) { S.add(m.hero); R.render(S, cam); S.remove(m.hero) }, ink(px) { inkWidth.value = clamp(0.8 / (px / H), 0.0035, 0.007) } }
}

const upload = (gl, t, cv, mip) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); if (mip) gl.generateMipmap(gl.TEXTURE_2D) }

Object.assign(City.prototype, {
  async load() {
    const st = this.st = studio(); this.yaw = 0.45; this.hero3 = await mecha({ only: ['Stand', 'Walking', 'Running'], bodies: [], first: false }); for (const s in this.hero3.on) this.hero3.on[s] = false
    this.hero3.play('Stand'); this.tex3 = this.gl.createTexture(); this.gl.bindTexture(this.gl.TEXTURE_2D, this.tex3); this.params(this.gl.LINEAR); st.aim(43 * PI / 180); return City0.load.call(this)
  },
  /** equip = kode set saben slot; class = awak. Set digawe dhisik, lagi diganti, dadi ora ana kedhip. */
  async dress(h, equip) {
    if (h !== this.lead) return; const m = this.hero3, c = this.body || 'warrior', job = this.job = (this.job || 0) + 1, on = Object.fromEntries(WORN.map((s) => [s, setOf(equip[s])]))
    this.wearing = equip; await Promise.all([...new Set(Object.values(on).filter(Boolean))].map((id) => m.need(id, c)).concat(Object.values(on).every(Boolean) ? [] : m.needBare(c))); if (job !== this.job) return
    h.cls = c; m.cls = c; Object.assign(m.on, on); await m.wield(false); for (const id of this.arm || []) if (id) { await m.wield(id); if (job !== this.job) return } if (!this.arm?.[0]) m.on.weapon = false; m.dress()
  },
  setArm(a) { this.arm = a; return this.wearing ? this.dress(this.lead, this.wearing) : Promise.resolve() },
  setBody(c) { this.body = c; return this.wearing ? this.dress(this.lead, this.wearing) : Promise.resolve() },
  idlePose() { return this.set.guard }, // tick mesin njaluk pose; sing digambar dudu iki
  stride(mx, mz) { const x = this.wx, z = this.z; City0.stride.call(this, mx, mz); const dx = this.wx - x, dz = (this.z - z) / 0.85, d = Math.hypot(dx, dz); this.speed = lerp(this.speed || 0, d, 0.35); if (d > 0.8) this.yaw3 = Math.atan2(dx, -dz); this.yaw = turn(this.yaw, this.yaw3 ?? this.yaw, 0.3) },
  arrive() { const p = this.goal; City0.arrive.call(this); if (p) this.yaw3 = Math.atan2(p.x - this.wx, -((p.type === 'stall' ? p.z - 215 : p.z) - this.z)) },
  drawHero() {
    const m = this.hero3, st = this.st, k = this.K * this.proj(this.z) * UNIT
    if (this.T3 === undefined || this.T - this.T3 >= TWOS || this.T < this.T3 || this.st !== this.shot3) this.snapHero(m, st, k)
    this.blob(this.wx, this.z, 220, 0.8); this.blob(this.wx, this.z, 120, 0.55); this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.vb); const [x, y] = this.ground(this.wx, this.z), a = BOX.w / 2 * k, c = this.shine
    this.card(0, this.tex3); this.quad(x - a, y - BOX.dn * k * ASP, x + a, y + BOX.up * k * ASP, [0, 0, 1, 1], [...c, 1])
  },
  /** Potret anyar jagoan: iki sing abot, mula mung saben TWOS tik. */
  snapHero(m, st, k) {
    this.shot3 = st; const need = k * H * ASP * this.H / 2, size = Math.min(1280, Math.ceil(need * 1.15 / 64) * 64), dt = Math.min(0.1, (this.T - (this.T3 ?? this.T)) / 60); this.T3 = this.T
    const v = this.speed * 60 / UNIT, clip = v < 0.18 ? 'Stand' : this.fast > 0.5 && v > 1.9 ? 'Running' : 'Walking'; m.play(clip); m.act.timeScale = PACE[clip] ? clamp(v / PACE[clip], 0.45, 1.6) : 1; m.mix.update(dt); m.hero.rotation.y = this.yaw; m.pose()
    const L = this.lampAt(this.wx, this.z - 60), lit = this.lit = (this.lit || L).map((q, i) => lerp(q, L[i], 0.45)), sp = this.spotAt(this.wx, this.z), g = lampSides(this.wx, this.z, sp), c = this.shine = (this.shine || [1, 1, 1]).map((o, i) => lerp(o, sp.reduce((a, s) => a + s.c[i] * s.k * 0.05, 1), 0.55)); st.glow.forEach((l, i) => ['r', 'g', 'b'].forEach((q, j) => { l.color[q] = lerp(l.color[q], g[i][j], 0.55) }))
    st.aim(Math.atan(this.camh / Math.max(600, 2400 + this.z - this.cz))); st.ink(size); const w = Math.round(size * BOX.w / H); if (st.w !== w || st.h !== size) st.R.setSize(st.w = w, st.h = size, false); st.draw(m); upload(this.gl, this.tex3, st.R.domElement)
  },

  /* ---------- NPC ing njero toko ---------- */
  /** Siapake NPC toko 3D; dipanggil wiwit jagoan nyedhak, dadi pas lawang mbukak wis ana. */
  host(npc, now) { slice.budget = now ? 14 : 5; if (!live) pace.rest = rest // now = toko wis mbukak, pemain ngenteni
    const p = M.PLACES.find((q) => q.open?.npc === npc), id = p && npcOf(p); if (!id) return Promise.reject(new Error('No 3D body for ' + npc)); const box = this.hosts ||= {}
    this.rig3 ||= (register(), mecha({ only: ['Stand'], bodies: [], first: false }).then((m) => { m.play('Stand'); return m }))
    this.keep = [id, ...(this.keep || []).filter((k) => k !== id)] // mung loro pungkasan sing disimpen: siji NPC mangan memori GPU puluhan MB
    const tidy = (m) => { for (const k of this.keep.slice(2)) { if (!m.bare[k]?.done || m.cls === k) continue; m.drop('', k); delete box[k]; this.keep = this.keep.filter((q) => q !== k) } }
    return box[id] ||= this.rig3.then(async (m) => { await m.needBare(id); await finish(m, id); if (!live) await this.warm(m, id); tidy(m); return { m, id } }).catch((e) => { delete box[id]; throw e })
  },
  /** Tekstur, shader lan wujud dikirim menyang GPU siji-siji, sadurunge digambar pisanan. */
  async warm(m, id) {
    const { R, S, cam } = this.st, seen = new Set(), maps = []; m.setBody(id); hands(m); m.hero.traverse((o) => { if (o.visible) for (const q of [o.material].flat()) if (q) for (const k of ['map', 'emissiveMap', 'bumpMap']) if (q[k] && !seen.has(q[k])) { seen.add(q[k]); maps.push(q[k]) } })
    for (const t of maps) { await nextFrame(); R.initTexture(t) } await nextFrame(); await R.compileAsync(m.hero, cam, S); await nextFrame()
  },
  /** Gambar NPC toko ing kanvas 2D. t = detik, talk = 0..1 tangan ngajak omong, look = -1..1 noleh. */
  drawHost({ m, id }, cv, { t, talk, nod, look }) {
    const st = this.st, h = cv.height, w = cv.width, B = m.bones; if (!w || !h) return; if (m.cls !== id) { m.setBody(id); hands(m) } m.hold = true
    m.act.time = t % m.clips.Stand.duration; m.mix.update(0); m.hero.rotation.y = 0.5 + look * 0.1; m.pose(); clear(m)
    const Q = () => new THREE.Quaternion(), rot = (n, x, y, z) => { const b = B[n]; m.hero.updateMatrixWorld(true); const q = b.parent.getWorldQuaternion(Q()), r = Q().setFromEuler(new THREE.Euler(x, y, z)), hq = m.hero.quaternion; r.premultiply(hq).multiply(hq.clone().invert()); b.quaternion.premultiply(q.clone().invert().multiply(r).multiply(q)) }, keep = {}
    for (const n of ['Hips', 'Spine', 'Spine2', 'Neck', 'Head', 'LeftUpLeg', 'RightUpLeg', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'RightHand']) keep[n] = B[n].quaternion.clone(); const hip = B.Hips.position.clone()
    const s = Math.sin(t * 0.85), b = Math.sin(t * 1.9), g = Math.sin(t * 3.4) * talk // ngalih bobot, ambegan, tangan sing melu omong
    rot('Spine', 0.02 * b + nod * 0.1, 0.06 * Math.sin(t * 0.5), 0.035 * s); rot('Spine2', 0.015 * b, 0.05 * Math.sin(t * 0.5 - 0.6) + talk * 0.08, -0.02 * s); rot('Head', nod * 0.22, look * 0.4, -0.02 * s)
    rot('LeftArm', -0.05 * s - 0.04, 0, 0.05 + 0.03 * b); rot('RightArm', 0.05 * s - talk * (0.42 + 0.1 * g), 0, -0.05 - 0.03 * b - talk * 0.16); rot('RightForeArm', -0.1 - talk * (0.95 + 0.22 * g), -talk * 0.25, 0); rot('LeftForeArm', -0.12 - 0.05 * s, 0, 0)
    m.hero.updateMatrixWorld(true); m.bare[id]?.update?.(); m.hero.updateMatrixWorld(true)
    const { R } = st, c = st.cam, was = [c.left, c.right, c.top, c.bottom], H0 = 2.3, W0 = H0 * w / h; R.setSize(w, h, false); st.w = 0; R.setViewport(0, 0, w, h); st.glow.forEach((l) => l.color.setRGB(0, 0, 0)); Object.assign(c, { left: -W0 / 2, right: W0 / 2, top: H0 - 0.12, bottom: -0.12 }); c.updateProjectionMatrix(); st.aim(0.1); inkWidth.value = clamp(0.9 / (h / H0), 0.0025, 0.006); R.shadowMap.needsUpdate = true; st.draw(m)
    const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(R.domElement, 0, 0, w, h); [c.left, c.right, c.top, c.bottom] = was; c.updateProjectionMatrix(); for (const n in keep) B[n].quaternion.copy(keep[n]); B.Hips.position.copy(hip)
  },

  /* ---------- NPC & warga ---------- */
  async people() {
    const t0 = performance.now(), R = M.seeded(4), far = (p) => Math.hypot(p.x - M.SPAWN.x, p.z - M.SPAWN.z), crowd = M.CROWD.map(([c, s]) => c + setOf(s)), keyOf = (p) => npcOf(p) ? 'npc-' + npcOf(p) : p.wear[0] + setOf(p.wear[1])
    this.npcs = []; this.crowd = []; const all = M.PLACES.filter((p) => p.wear).sort((a, b) => far(a) - far(b)), keys = [...new Set([...all.map(keyOf), ...crowd])], rest = () => new Promise((r) => setTimeout(r, 30))
    if (live) register(); const m = live && await mecha({ only: ['Stand', 'Walking', 'Running'], bodies: [], first: false }); this.baked = {}
    const make = async (key) => { if (key.startsWith('npc-')) { const id = key.slice(4), snap = m.snap; await rest(); await m.needBare(id); finish(m, id); m.setBody(id); hands(m); m.snap = (a, b) => { snap(a, b); clear(m) }; const stand = this.shoot(m, key + '_stand', 'Stand', 9, 2, 384); m.snap = snap; m.drop('', id); return { stand } } const [, c, id] = /^(\D+)(\d+)$/.exec(key), out = {}; await rest(); await m.need(id, c); m.cls = c; for (const s of WORN) m.on[s] = id; m.on.weapon = false; m.dress(); out.stand = this.shoot(m, key + '_stand', 'Stand', 9, 2, 384); if (crowd.includes(key)) out.walk = this.shoot(m, key + '_walk', 'Walking', 5, 10, 256); m.drop(id, c); return out }
    const load = async (key) => { const [stand, walk] = await Promise.all([this.sheet(key + '_stand', 9, 2), crowd.includes(key) && this.sheet(key + '_walk', 5, 10)]); return { stand, walk } }
    const soon = {}, ask = (i) => { const k = keys[i]; if (k && !soon[k]) { soon[k] = load(k); soon[k].catch(() => {}) } return soon[k] } // papat sekaligus, sing cedhak dhisik
    for (const key of keys) try {
      const at = keys.indexOf(key); if (!live) for (let i = 1; i < 4; i++) ask(at + i)
      const { stand, walk } = await (live ? make(key) : ask(at)); for (const p of all) if (keyOf(p) === key) this.npcs.push({ p, x: p.x, z: p.z - 215, stand, yaw: 0, ph: R() * 200 })
      if (walk) for (let i = crowd.indexOf(key); i < 9; i += crowd.length) { const a = M.PLACES[R() * M.PLACES.length | 0], [x, z] = M.push(a.px + (R() - 0.5) * 500, a.pz - 150); this.crowd.push({ x, z, stand, go: walk, way: [], yaw: 0, gait: R(), ph: R() * 200, v: 7.5 + R() * 3, wait: 0 }) }
    } catch (e) { console.error('City people: ' + key, e) }
    this.bakeMs = performance.now() - t0
  },
  /** Lembar sing wis dipotret (mecha/people/*.webp). */
  async sheet(name, nd, n) {
    const get = () => fetch(optUrl(SHEETS + name + '.webp')).then((r) => { if (!r.ok) throw new Error('Missing ' + name + '.webp'); return r.blob() }), again = (n) => get().catch((e) => { if (!n) throw e; return new Promise((r) => setTimeout(r, 2000)).then(() => again(n - 1)) }), b = await again(3), k = this.lite ? 0.7 : 1; let im = await createImageBitmap(b, { premultiplyAlpha: 'premultiply' }); if (k < 1) im = await createImageBitmap(im, { resizeWidth: im.width * k | 0, resizeHeight: im.height * k | 0, resizeQuality: 'high' })
    const t = this.gl.createTexture(); upload(this.gl, t, im, true); this.params(this.gl.LINEAR_MIPMAP_LINEAR); im.close(); return { t, nd, n }
  },
  /** Potret siji sandhangan: nd arah (0 = madhep kamera .. 180 = geger, sisih liyane dicerminake) x n gambar. */
  shoot(m, name, clip, nd, n, size) {
    const { R } = this.st, gl = this.gl, h = size, w = Math.round(h * BOX.w / H), t = gl.createTexture(), was = m.hero.rotation.y; R.setSize(w * nd, h * n, false); this.st.w = 0; this.st.glow.forEach((l) => l.color.setRGB(0, 0, 0)); this.st.aim(43 * PI / 180); this.st.ink(h); R.autoClear = false; R.setScissorTest(false); R.clear(); m.hold = true
    for (let j = 0; j < n; j++) for (let i = 0; i < nd; i++) { m.hero.rotation.y = i / (nd - 1) * PI; m.snap(clip, clip === 'Stand' ? j * 0.5 : j / n); R.setViewport(i * w, h * (n - 1 - j), w, h); R.clearDepth(); this.st.draw(m) }
    const c = this.baked[name] = document.createElement('canvas'); c.width = w * nd; c.height = h * n; c.getContext('2d').drawImage(R.domElement, 0, 0); upload(gl, t, R.domElement, true); this.params(gl.LINEAR_MIPMAP_LINEAR); R.setViewport(0, 0, w, h); R.autoClear = true; m.hero.rotation.y = was; return { t, nd, n }
  },
  person(q) {
    const [x, y] = this.ground(q.x, q.z), k = this.K * this.proj(q.z) * UNIT; if (Math.abs(x) > 1 + 1.4 * k || q.z < this.cz - 500) return; const walk = !q.p && q.walk, s = walk ? q.go : q.stand
    const dx = this.wx - q.x, dz = this.z - q.z, goal = q.p ? (Math.hypot(dx, dz) < 900 ? clamp(Math.atan2(dx, -dz), -2.2, 2.2) : 0.35 * Math.sin(q.ph)) : q.yaw3 ?? 0; q.yaw = turn(q.yaw, goal, 0.1); const yaw = turn(0, q.yaw, 1), i = Math.round(Math.abs(yaw) / PI * (s.nd - 1)), flip = yaw < 0
    const al = q.al = lerp(q.al ?? 1, q.p && this.covers(q.x, q.z, 330) ? 0.2 : 1, 0.14), sp = this.spotAt(q.x, q.z), lit = tint(this.lampAt(q.x, q.z - 60)).map((o, i) => sp.reduce((a, s) => a + s.c[i] * s.k * 0.12, o)), a = BOX.w / 2 * k; this.blob(q.x, q.z, 200, 0.75 * al); this.card(0, s.t, this.haze(q.z) * 0.6)
    const put = (j, o) => { const u0 = i / s.nd, u1 = (i + 1) / s.nd; this.quad(x - a, y - BOX.dn * k * ASP, x + a, y + BOX.up * k * ASP, [flip ? u1 : u0, j / s.n, flip ? u0 : u1, (j + 1) / s.n], [...lit, o]) }
    if (walk) return put(Math.floor(q.gait * s.n) % s.n, al); put(0, al); put(1, al * (0.5 - 0.5 * Math.cos((this.T + q.ph) * 0.028))) // ambegan: rong gambar dicampur alon
  },
})
