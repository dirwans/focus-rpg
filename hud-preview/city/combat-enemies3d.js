/* The five field enemies (Puffling, Moss Hopper, Leaf Boar, Twig Imp, Lumora Behemoth) drawn as the 3D models that
 * the Enemies Workshop approved instead of the 2D cards. Rocks, giant roots, crystals and the Root burst are 3D too
 * (combat-enemies3d-fx.js); cracks, marks, dust, leaves, waves and the Lumora beam are still drawn by the field. The 2D
 * cards stay loaded for the aim points and as the fallback. `?foes3dfx=0` = 3D bodies with the field's 2D effects.
 *
 * Nothing here writes to `f`, `f.e` or `f.e.pose`, and nothing calls Math.random(): co-op compares the three players'
 * state, so one stray write would desync them. On by default; `?foes3d=0` = the 2D cards. While a model is missing, damaged or still
 * loading, that enemy is drawn the old way, so an enemy can never disappear.
 *
 * One WebGL renderer draws all enemies of a tick into one tiled canvas, which is uploaded once and then cut into
 * quads by drawFoe. Same 17 deg tilt, same three lights, same exposure as the hero, so both belong to one world.
 */
const QP = new URLSearchParams(location.search)
const ON = QP.get('foes3d') !== '0' // on by default since 2026-12-28 (user's yes)
export const foes3dOn = ON

if (ON) boot().catch((err) => { console.warn('[foes3d] enemies stay 2D:', err) })

async function boot() {
  const [THREE, { GLTFLoader }, { MeshoptDecoder }, { RoomEnvironment }, { addFlash }, { optUrl }, POSE,
    puffM, hopM, boarM, impM, bossM, { makeFieldFx }] = await Promise.all([
    import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js'),
    import('three/addons/environments/RoomEnvironment.js'), import('../enemies-lab/hit-flash.js'),
    import('../../src/chars/mecha/opt-assets.js'), import('./enemies3d-pose.js'),
    import('../enemies-lab/puffling-motion.js'), import('../enemies-lab/hopper-motion.js'),
    import('../enemies-lab/leafboar-motion.js'), import('../enemies-lab/twigimp-motion.js'),
    import('../enemies-lab/behemoth-motion.js'), import('./combat-enemies3d-fx.js'),
  ])
  const AT = window.ArcadeStage
  if (!AT?.T || !window.ArcadeEnemies) return
  const { Stage, T } = AT, EN = window.ArcadeEnemies
  const { fieldPose, poseNames } = POSE
  const CD = window.COMBAT3D || {}, LAB = CD.heroLight || null, dep = CD.depth || {}
  const USE_2 = !!dep.d2, USE_C = dep.raw !== '0' && String(dep.raw ?? '').includes('c')

  const D2R = Math.PI / 180, U = 2.26 / 680, PXM = 1 / U, ASP = 16 / 9 // 300.9 field px per metre: the enemies' scale, not the hero's
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const TILT = (USE_2 ? 17 : 12) * D2R, STILT = Math.sin(TILT), CTILT = Math.cos(TILT)
  const EXPO = LAB ? LAB.exposure : USE_2 ? 1.08 : USE_C ? 1.02 : 1.04
  const ENVI = LAB ? LAB.env : USE_2 ? 0.34 : USE_C ? 0.26 : 0.58
  /* [colour, strength, x, y, z] — the hero's own set, so light falls the same way on both bodies. */
  const SET = LAB ? [LAB.key, LAB.rim, LAB.cool]
    : USE_2 ? [[0xfff0d4, 3.65, -2.6, 4.1, 3.3], [0x9ff2b8, 1.35, 2.4, 2.9, -3.4], [0x5d82a8, 0.42, 3.6, 1.8, 2.2]]
      : USE_C ? [[0xffe8c4, 2.85, -2.9, 5.0, 2.6], [0x88e6a6, 0.95, 2.6, 2.8, -3.4], [0x6e9088, 0.28, 3.2, 1.4, 1.9]]
        : [[0xfff1e0, 1.7, 2.4, 4.8, 3.8], [0xb8a2ff, 1.55, -3, 2, -3], [0x9ab4ff, 0.85, -3, 2.5, 2.5]]
  const NAMES = ['key', 'rim', 'cool']
  /* `mid` = the tumble pivot in art px, the number the workshop rig reads (the Puffling's is h * 0.45 of its card). */
  const KIND = {
    puff: { M: puffM, glb: 'enemies3d/puffling/puffling_rig.glb', yaw: -90 * D2R, mid: 240 },
    hopper: { M: hopM, glb: 'enemies3d/hopper/hopper_rig.glb', yaw: -90 * D2R, mid: 235 },
    boar: { M: boarM, glb: 'enemies3d/boar/boar_rig.glb', yaw: -90 * D2R, mid: 262 },
    imp: { M: impM, glb: 'enemies3d/twig_imp/twig_imp.glb', yaw: -36 * D2R, mid: 235 },
    boss: { M: bossM, glb: 'enemies3d/lumora_behemoth/lumora_behemoth.glb', yaw: -36 * D2R, mid: 190, two: true },
  }
  const kinds = Object.entries(KIND).map(([key, K]) => Object.assign(K, { key, ok: false, bad: false }))
  const BUDGET = { high: 2.6e6, medium: 1.3e6, low: 0.5e6 } // atlas pixels per tick; small first when it is heavy
  const CAP = { high: 2048, medium: 1536, low: 1024 }
  const BOSS_BACK = 1.1 // m up the picture: the 3D front paw reaches towards the camera, so it stood on the grass below the 2D one
  const shadowsOn = () => CD.gfx !== 'low' && CD.preset?.shadows !== false

  /* ---------- one renderer for every enemy ---------- */
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: QP.get('foes3ddbg') === '1' })
  R.outputColorSpace = THREE.SRGBColorSpace
  R.toneMapping = THREE.ACESFilmicToneMapping
  R.toneMappingExposure = EXPO
  R.setClearColor(0, 0)
  R.setPixelRatio(1)
  R.autoClear = false
  R.shadowMap.enabled = shadowsOn()
  const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture

  const FX = QP.get('foes3dfx') === '0' ? null : makeFieldFx({ R, env, envI: ENVI, lights: SET })
  const FXPART = 0.3 // the effects' share of the sheet: they may never make the bodies blurry
  const state = { T: -1, force: -1, ready: false, busy: false, warn: 0, tex: new Map(), tiles: new WeakMap(), fx: new WeakMap(), atlas: null }
  const BOX = new THREE.Box3(), PB = new THREE.Box3(), VA = new THREE.Vector3(), VB = new THREE.Vector3()
  const say = (msg, err) => { if (!state.warn++) console.warn('[foes3d] ' + msg, err || '') }

  const chain = () => { // mover > facing > body > piv > inner > off > sq, as in enemies-lab.js
    const g = () => new THREE.Group(), mover = g(), facing = g(), body = g(), piv = g(), inner = g(), off = g(), sq = g()
    mover.add(facing); facing.add(body); body.add(piv); piv.add(inner); inner.add(off); off.add(sq)
    return { mover, facing, body, piv, inner, off, sq }
  }
  /** The room the body needs in the picture, as it is actually posed: x = half width, y = below / above the feet, in
   *  metres of the tile. Box3 only ever sees a SkinnedMesh in its bind pose, and the Behemoth's bind pose is a sprawl
   *  twice the size of any frame the field shows. Measured through the tile's own camera: a claw that reaches towards
   *  it looks bigger than it is, and that is what cut the raised arms off. Sampled: 1,400 points a mesh are enough.
   *  A frame whose bones went non-finite is skipped rather than merged: one NaN would make every tile of that kind NaN. */
  function posedBox(K, dist) {
    PB.makeEmpty()
    for (const o of [...K.skins, ...K.plains]) {
      if (!Number.isFinite(o.matrixWorld.elements[12])) continue
      const pos = o.geometry.attributes.position, n = pos.count, step = Math.max(1, Math.floor(n / 1400))
      for (let i = 0; i < n; i += step) { // applyBoneTransform skins whatever vector it is handed, so load the vertex first
        const v = VA.fromBufferAttribute(pos, i)
        if (o.isSkinnedMesh) o.applyBoneTransform(i, v)
        v.applyMatrix4(o.matrixWorld)
        const near = dist / Math.max(dist * 0.2, dist - v.y * STILT - v.z * CTILT)
        const x = v.x * near, y = (v.y * CTILT - v.z * STILT) * near
        if (Number.isFinite(x) && Number.isFinite(y)) PB.expandByPoint(VB.set(x, y, 0))
      }
    }
    return PB
  }
  /** pose.fl: the body lies down, so lift the actor until its lowest point is on the floor (enemies-lab.js toGround). */
  const toGround = (a) => {
    a.mover.updateMatrixWorld(true); BOX.setFromObject(a.mover, true)
    if (BOX.min.y < 0) a.body.position.y -= BOX.min.y
  }
  const fade = (mats, al) => {
    const see = al < 0.999
    for (const m of mats) { if (m.transparent !== see) { m.transparent = see; m.depthWrite = !see; m.needsUpdate = true }; m.opacity = al }
  }
  /** The tile is exactly `box` metres around the spot the feet stand on, framed by the hero's tilted camera. */
  function frame(K, box, tw, th) {
    const Hm = box.up + box.dn, dist = 7 * Hm / 3.8, cam = K.cam
    cam.fov = 2 * Math.atan((Hm / 2) / dist) / D2R
    cam.near = Math.max(0.05, dist * 0.05); cam.far = dist * 2.5 + 60
    cam.position.set(0, STILT * dist, CTILT * dist)
    cam.lookAt(0, 0, 0)
    cam.setViewOffset(tw, th, 0, -(box.up / Hm - 0.5) * th, tw, th) // setViewOffset also sets the aspect
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true)
  }
  const poseBones = (K, p, artM) => (K.two ? K.M.poseBones(K.mesh, p) : K.M.poseBones(K.mesh, p, artM))

  /* ---------- one model, one scene, one camera per kind ---------- */
  async function load(K) {
    const res = await fetch(optUrl((window.ARCADE_BASE || '') + '/assets/' + K.glb)).catch(() => null)
    const data = res && res.ok ? await res.arrayBuffer() : null
    if (!data || new TextDecoder().decode(data.slice(0, 4)) !== 'glTF') return (K.bad = true, say('no model for ' + K.key))
    let root
    try { root = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, '')).scene } catch (err) { return (K.bad = true, say('damaged model for ' + K.key, err)) }
    const flash = { value: 0 }, mats = new Set(), bones = [], skins = [], plains = []
    root.traverse((o) => {
      if (!o.isMesh) return
      o.frustumCulled = false; o.castShadow = o.receiveShadow = true
      ;(o.isSkinnedMesh ? skins : plains).push(o)
      for (const m of [o.material].flat()) { addFlash(m, flash); mats.add(m) }
    })
    root.traverse((o) => { if (o.isBone) bones.push({ o, y: o.position.y, x: o.rotation.x, b0: o.position.toArray() }) })
    const actor = chain(), S = new THREE.Scene()
    S.environment = env; S.environmentIntensity = ENVI
    S.add(actor.mover)
    actor.sq.add(root)
    actor.facing.rotation.y = K.yaw // always the field's left: a right-facing enemy is the same picture mirrored
    const lights = {}
    NAMES.forEach((n, i) => {
      const [c, power, x, y, z] = SET[i], l = new THREE.DirectionalLight(c, power)
      l.position.set(x, y, z); S.add(l); lights[n] = l
    })
    const key = lights.key, pr = CD.preset || {}, px = LAB && (pr.shadowSize || 0) >= 1024 ? LAB.shadowSize : (pr.shadowSize || 1024)
    key.castShadow = shadowsOn(); key.shadow.mapSize.set(px, px)
    key.shadow.bias = -0.0005; key.shadow.normalBias = LAB ? 0.02 : 0.025
    if (LAB) key.shadow.intensity = LAB.shadow
    else if (USE_2) key.shadow.intensity = 0.58
    Object.assign(K, { mesh: { root, bones, flash, materials: [...mats] }, actor, S, lights, skins, plains,
      cam: new THREE.PerspectiveCamera(30, 1, 0.2, 200), names: poseNames(K.M) })
  }

  /** The room a kind needs, measured from its own approved motions rather than guessed: every clip of the module, and
   *  for the Boss every move with the field's own swing/turn numbers. `box` = standing, `big` = tumbling or striking. */
  function measure(K) {
    const M = K.M, mid = K.midPx * M.PX2M, dist = 7 * (K.key === 'boss' ? 15 : 2.5) / 3.8 // frame()'s distance for the smallest tile: nearer = bigger = safe
    const base = { hw: 0.6, up: 0.9, dn: 0.25 }, big = { hw: 0.6, up: 0.9, dn: 0.25 }
    const put = (pose, wide) => {
      M.applyRoot(K.actor, pose, { axis: 'x', home: [0, 0, 0], travel: 0, mid })
      poseBones(K, pose, K.artM)
      if (pose.fl) toGround(K.actor)
      K.actor.mover.updateMatrixWorld(true); const bb = posedBox(K, dist)
      if (bb.isEmpty()) return // a frame whose bones went non-finite must not set the room
      for (const b of wide ? [big] : [base, big]) {
        b.hw = Math.max(b.hw, Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x)))
        b.up = Math.max(b.up, bb.max.y)
        b.dn = Math.max(b.dn, -bb.min.y)
      }
    }
    const fake = (pose, clip, t, mv) => ({ k: K.key, culprit: false, v: 2, gl: 0.6, mv: mv || null, e: { pose, clip, t } })
    for (const mo of M.motionList()) {
      const len = mo.len || 120, step = Math.max(1, Math.round(len / 22))
      for (let t = 0; t <= len; t += step) {
        const pose = fieldPose(fake(M.evaluate(mo.key, t), mo.key, t), M, K.names)
        put(pose, (pose.fl || 0) > 0.02 || Math.abs((pose.tum || 0) % 360) > 30)
      }
    }
    if (K.key === 'boss') { // a strike only exists once the field's own keys are played, and it reaches furthest: arms overhead, a slam
      const REST = window.ArcadeBehemoth.REST || {}
      const keyPose = (keys, t) => { // the field's own step(): between two keys, whatever a key leaves out is at rest
        let a = {}, t0 = 0, b = keys[0]
        for (const q of keys) { b = q; if (t <= b[0]) break; a = b[1]; t0 = b[0] }
        const u = t >= b[0] ? 1 : (t - t0) / Math.max(1, b[0] - t0), p = {}
        for (const n of Object.keys({ ...REST, ...a, ...b[1] })) { const r = REST[n] || 0, va = a[n] ?? r, vb = b[1][n] ?? r; p[n] = va + (vb - va) * u }
        return p
      }
      for (const n of Object.keys(window.ArcadeBehemoth.MOVES)) {
        const { keys } = window.ArcadeBehemoth.MOVES[n], end = keys[keys.length - 1][0], step = Math.max(1, Math.round(end / 22))
        const ts = new Set(keys.map((q) => q[0])); for (let t = 0; t <= end; t += step) ts.add(t)
        for (const t of ts) put(fieldPose(fake(keyPose(keys, t), 'idle', 0, { n, t }), M, K.names), true)
      }
    }
    for (const b of [base, big]) {
      const q = (v) => Math.ceil(v * 1.08 * 4) / 4 // a little air, and a whole number of 32 px steps
      b.hw = q(b.hw); b.up = q(b.up); b.dn = q(b.dn + 0.15); b.H = b.up + b.dn
    }
    K.box = base; K.big = big
    const ext = Math.max(big.hw, big.H) + 2
    Object.assign(K.lights.key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: ext * 3 + 40 })
    K.lights.key.shadow.camera.updateProjectionMatrix()
  }

  /** Compile the programs before the first enemy of this kind shows on screen: opaque, fading, with and without shadows. */
  function warm(K) {
    const b = K.box, th = 96, tw = Math.max(48, Math.round(th * 2 * b.hw / b.H)), was = R.shadowMap.enabled
    R.setSize(tw, th, false)
    const p = {}
    for (const n of K.names) p[n] = n === 'al' || n === 'sq' || n === 'sx' ? 1 : 0
    K.mesh.flash.value = 0
    for (const sh of [true, false]) {
      R.shadowMap.enabled = sh
      K.lights.key.castShadow = sh && shadowsOn()
      for (const al of [1, 0.5]) {
        fade(K.mesh.materials, al)
        K.actor.mover.updateMatrixWorld(true)
        frame(K, b, tw, th)
        R.setViewport(0, 0, tw, th); R.setScissor(0, 0, tw, th); R.setScissorTest(true)
        R.setClearColor(0x000000, 0); R.clear(true, true, true)
        R.render(K.S, K.cam)
      }
    }
    R.setScissorTest(false)
    R.shadowMap.enabled = was; K.lights.key.castShadow = shadowsOn()
    fade(K.mesh.materials, 1)
  }

  /* ---------- where an enemy stands on the stage ---------- */
  function geom(st, f) {
    const K = KIND[f.k], e = f.e
    if (!K?.ok || !e?.pose) return null
    const m = (st.dir * (f.face ?? 1) < 0) ? 1 : 0, jx = f.frz ? (f.frz % 2 ? 9 : -9) : 0
    const X = st.fx2w(e.x) - (f.way || -1) * (f.d.off || 0)
    const [gx, gy] = st.ground(X, f.z), u = st.K * st.proj(f.z)
    // 1 m = 300.9 field px. The Boss model is 0.0070 m per art px against the field art's 0.00632, hence 0.903.
    const k = u * PXM * (f.k === 'boss' ? 0.903 : 1) * (f.size / T[f.k].size)
    const al = (e.pose.al ?? 1) * f.fade
    if (al <= 0.004) return null
    const box = ((e.pose.fl || 0) > 0.02 || Math.abs((e.pose.tum || 0) % 360) > 30 || (K.key === 'boss' && f.mv?.n)) ? K.big : K.box
    const lift = -e.y * u * f.size * ASP + (f.k === 'boss' ? BOSS_BACK * k * ASP : 0), gyE = gy + lift, s = m ? -1 : 1
    const xl = gx + jx * u * f.size * s - box.hw * k, xr = gx + jx * u * f.size * s + box.hw * k
    const yt = gyE + box.up * k * ASP, yb = gyE - box.dn * k * ASP
    if (xr < -1.05 || xl > 1.05 || yt < -1.05 || yb > 1.05) return null
    return { K, m, X, gx, gy, gyE, xl, xr, yt, yb, u, k, al, box, jx, s }
  }

  /* ---------- one tiled canvas per tick ---------- */
  function layout(st, list, scale, maxDim) {
    let area = 0
    for (const it of list) {
      if (it.fx) { // a piece of the screen, not a body
        const s = Math.min(1, Math.sqrt(FXPART * (BUDGET[CD.gfx || 'high'] || 2.6e6) / it.n / (it.pw * it.ph)), maxDim / it.pw, maxDim / it.ph) * scale
        it.tw = Math.max(32, Math.ceil(it.pw * s / 32) * 32); it.th = Math.max(32, Math.ceil(it.ph * s / 32) * 32); area += it.tw * it.th; continue
      }
      const b = it.g.box, Hm = b.up + b.dn, pxm = it.g.k * st.W / 2
      it.th = Math.max(32, Math.round(Hm * pxm * scale / 32) * 32)
      it.tw = Math.max(32, Math.round(it.th * 2 * b.hw / Hm))
      if (it.tw > maxDim) { it.th = Math.max(32, Math.round(it.th * maxDim / it.tw / 32) * 32); it.tw = Math.max(32, Math.round(it.th * 2 * b.hw / Hm)) }
      area += it.tw * it.th
    }
    let x = 0, y = 0, shelf = 0, AW = 0
    for (const it of list.slice().sort((a, b) => b.th - a.th || a.i - b.i)) {
      if (x + it.tw > maxDim && x > 0) { x = 0; y += shelf; shelf = 0 }
      it.tx = x; it.ty = y; x += it.tw; shelf = Math.max(shelf, it.th); AW = Math.max(AW, x)
    }
    return { AW, AH: y + shelf, area }
  }

  function build(st, gl) {
    state.T = st.T
    state.tiles = new WeakMap(); state.fx = new WeakMap()
    state.atlas = null
    const list = []
    for (let i = 0; i < st.foes.length; i++) { const f = st.foes[i], g = geom(st, f); if (g) list.push({ f, g, i }) }
    if (FX) {
      const fx = [], add = (own, which, b, more) => fx.push({ fx: which, own, b, pw: (b.xr - b.xl) / 2 * st.W, ph: (b.yt - b.yb) / 2 * st.H, i: 1000 + fx.length, ...more })
      for (const f of st.foes) {
        if (f.k === 'imp' && KIND.imp.ok && f.roots) for (const q of f.roots) { const b = q.t < 44 && FX.rootBox(st, q); if (b) add(q, 'imp', b) }
        if (f.k === 'boss' && list.some((it) => it.f === f)) { const got = FX.bossBox(st, f); if (got) add(f, 'boss', got.b, { ring: got.ring }) }
      }
      for (const it of fx) { it.n = fx.length; list.push(it) }
    }
    if (!list.length) return null
    const gfx = CD.gfx || 'high', maxDim = Math.min(CAP[gfx] || 2048, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048)
    let scale = 1, lay = null
    for (let n = 0; n < 6; n++) {
      lay = layout(st, list, scale, maxDim)
      const over = Math.max(lay.area / (BUDGET[gfx] || 2.6e6), lay.AW / maxDim, lay.AH / maxDim)
      if (over <= 1) break
      scale = Math.max(0.12, scale / over * 0.97)
    }
    const AW = lay.AW, AH = lay.AH
    // The tiles follow the enemy's distance, so their sizes drift every frame. Re-allocating the canvas for that
    // costs more than drawing the bodies, so the sheet only changes on a coarse grid, and only when it really needs to.
    const pad = (v, was) => {
      const q = Math.min(maxDim, Math.ceil(v / 256) * 256)
      return q > was ? q : q < was * 0.75 ? Math.max(256, q) : was
    }
    const CW = pad(AW, R.domElement.width), CH = pad(AH, R.domElement.height)
    if (R.domElement.width !== CW || R.domElement.height !== CH) { R.setSize(CW, CH, false); R.setScissorTest(false); R.clear(true, true, true) }
    if (R.shadowMap.enabled !== shadowsOn()) {
      R.shadowMap.enabled = shadowsOn()
      for (const K of kinds) if (K.ok) K.lights.key.castShadow = shadowsOn()
    }
    for (const it of list) if (!it.fx) drawTile(it, CW, CH)
    for (const it of list) if (it.fx) drawFxTile(st, it, CW, CH) // after the bodies: the crystals gather between the claws
    let tex = state.tex.get(gl)
    if (!tex) { tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); st.params(gl.LINEAR); state.tex.set(gl, tex) }
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, R.domElement)
    gl.bindBuffer(gl.ARRAY_BUFFER, st.vb)
    R.setScissorTest(false)
    state.atlas = tex
    return tex
  }

  function drawTile(it, AW, AH) {
    const { f, g } = it, K = g.K, M = K.M
    const pose = fieldPose(f, M, K.names)
    M.applyRoot(K.actor, pose, { axis: 'x', home: [0, 0, 0], travel: 0, mid: K.midPx * M.PX2M })
    poseBones(K, pose, f.en.def.k * M.PX2M)
    if (pose.fl) toGround(K.actor)
    K.actor.mover.updateMatrixWorld(true)
    K.mesh.flash.value = f.e.flash > 2 ? (f.d.boss ? 0.16 : f.culprit ? 0.45 : 0.8) : 0
    fade(K.mesh.materials, g.al)
    for (const n of NAMES) if (LAB || USE_C) K.lights[n].position.x = SET[NAMES.indexOf(n)][2] * g.s // the sun turns with the body
    frame(K, g.box, it.tw, it.th)
    const vy = AH - it.ty - it.th
    R.setViewport(it.tx, vy, it.tw, it.th); R.setScissor(it.tx, vy, it.tw, it.th); R.setScissorTest(true)
    R.setClearColor(0x000000, 0); R.clear(true, true, true)
    R.render(K.S, K.cam)
    state.tiles.set(f, {
      tx: it.tx, ty: it.ty, tw: it.tw, th: it.th, AW, AH, m: g.m, g,
      uv: g.m ? [(it.tx + it.tw) / AW, it.ty / AH, it.tx / AW, (it.ty + it.th) / AH] : [it.tx / AW, it.ty / AH, (it.tx + it.tw) / AW, (it.ty + it.th) / AH],
      bones: K.key === 'boss' ? bossPoints(K) : null,
    })
  }

  /** Rocks, roots and crystals: the field's own camera, cut to the piece of the screen they need. */
  function drawFxTile(st, it, AW, AH) {
    const b = it.b
    if (it.fx === 'imp') FX.poseRoot(it.own)
    else {
      const f = it.own, body = state.tiles.get(f); let hands = null
      if (it.ring && body?.bones?.handL && body.bones.handR) {
        const g = body.g, X = (g.m ? -1 : 1) * (body.bones.handL[0] + body.bones.handR[0]) / 4 * (g.xr - g.xl) + (g.xl + g.xr) / 2
        const y = Math.min(0.86, g.yb + ((body.bones.handL[1] + body.bones.handR[1]) / 2 + 1) / 2 * (g.yt - g.yb)), [, gy] = st.ground(0, f.z), k = st.K * st.proj(f.z)
        hands = [st.view0 + X / k, (y - gy) / (k * ASP)]
      }
      it.hands = hands
      FX.poseBoss(st, f, hands)
    }
    const vy = AH - it.ty - it.th
    R.setViewport(it.tx, vy, it.tw, it.th); R.setScissor(it.tx, vy, it.tw, it.th); R.setScissorTest(true)
    R.setClearColor(0x000000, 0); R.clear(true, true, true)
    FX.draw(st, b, it.fx)
    state.fx.set(it.own, { hands: it.hands, quad: [b.xl, b.yb, b.xr, b.yt], uv: [it.tx / AW, it.ty / AH, (it.tx + it.tw) / AW, (it.ty + it.th) / AH] })
  }
  const fxQuad = (st, t, d = 1) => { if (!t?.quad || !state.atlas) return; st.gl.bindBuffer(st.gl.ARRAY_BUFFER, st.vb); st.bb(0); st.gl.bindTexture(st.gl.TEXTURE_2D, state.atlas); st.quad(...t.quad, t.uv, d === 1 ? WHITE : [d, d, d, 1]) }

  /** The Boss's chest and claws as points of its own tile picture (-1..1), so the 2D effects stick to the 3D body. */
  function bossPoints(K) {
    const find = (n) => K.mesh.bones.find((x) => x.o.name === n)?.o
    const body = find('body'), handR = find('handR'), handL = find('handL')
    if (!body) return null
    const at = (v) => { v.project(K.cam); return [v.x, v.y] }
    VA.set(0, 2.0, 3.7).applyMatrix4(body.matrixWorld) // the same spot the core light hangs at
    const out = { core: at(VA.clone()) }
    if (handR) { VB.setFromMatrixPosition(handR.matrixWorld); out.handR = at(VB.clone()) }
    if (handL) { VB.setFromMatrixPosition(handL.matrixWorld); out.handL = at(VB.clone()) }
    return out
  }

  /* ---------- the override: the same blob, the same effects, the same HP bar, a 3D body in the middle ---------- */
  const Stage0 = { drawFoe: Stage.prototype.drawFoe, solid3: Stage.prototype.solid3 }
  const WHITE = [1, 1, 1, 1], RED = [0.75, 0.16, 0.12, 1]
  const canUse = (st, f) => st.on && st.constructor === Stage && state.ready && KIND[f.k]?.mesh && !KIND[f.k].bad && f.e?.pose && f.en?.def

  /** The boxes and the programs cost a second each under a software rasteriser, so a kind is prepared once, off the
   *  frame loop, as soon as the stage knows its art — a sighting only falls back to this when the queue is behind. */
  function mount(K, en) {
    state.busy = true
    try { K.artM = en.def.k * K.M.PX2M; K.midPx = en.def.mid || K.mid; measure(K); warm(K); if (FX && window.STAGE?.st && !state.fxWarm) { state.fxWarm = true; FX.warm(window.STAGE.st) } K.ok = true } catch (err) { K.bad = true; say(K.key + ' not mounted', err) }
    finally { state.busy = false }
  }
  const prime = () => {
    const st = window.STAGE?.st
    if (!st) return setTimeout(prime, 120)
    const K = kinds.find((x) => !x.ok && !x.bad && st.kinds?.[x.key]?.def)
    if (K) { mount(K, st.kinds[K.key]); setTimeout(prime, 30) }
  }

  function drawFoe(f, flip = 1, a = 1) {
    const st = this, K = KIND[f.k]
    if (state.busy || !canUse(st, f)) return Stage0.drawFoe.call(st, f, flip, a)
    if (!K.ok) mount(K, f.en)
    const gl = st.gl, e = f.e
    let g, tex, t
    try {
      g = geom(st, f)
      if (!g) return Stage0.drawFoe.call(st, f, flip, a)
      if (state.T !== st.T) build(st, gl)
      t = state.tiles.get(f)
      if (!t && state.force !== st.T) { state.force = st.T; build(st, gl); t = state.tiles.get(f) }
      if (t && !(Number.isFinite(t.tw) && Number.isFinite(t.th))) t = null // a broken tile must never hide an enemy
      tex = t && state.atlas
      if (!tex) return Stage0.drawFoe.call(st, f, flip, a)
    } catch (err) { say('back to 2D cards', err); K.bad = true; return Stage0.drawFoe.call(st, f, flip, a) }

    state.busy = true
    try {
      st.blob(g.X, f.z, (190 + 80 * clamp((e.pose.tum || 0) / 85, 0, 1)) * f.size * (1 + Math.min(0, e.y) / 1400), 0.75 * f.fade)
      gl.bindBuffer(gl.ARRAY_BUFFER, st.vb)
      st.bb(0)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      if (f.culprit) { // keep the red edge that tells a Culprit apart
        const ox = 3 / (st.W / 2), oy = 3 / (st.H / 2)
        st.quad(g.xl - ox, g.yb - oy, g.xr + ox, g.yt + oy, t.uv, RED)
      }
      st.quad(g.xl, g.yb, g.xr, g.yt, t.uv, WHITE)
      if (f.en.def.fx && a > 0.5) { // the field's own 2D effects, with the body points taken off the model
        const J = EN.solve(f.en, e.pose, e.x + g.jx, e.y, st.idle + f.ph).J
        if (t.bones) {
          const [nx, ny] = st.ground(g.X, f.z)
          const toJ = (sx, sy) => [e.x + g.s * (sx - nx) / (f.size * g.u), -(sy - ny) / (f.size * g.u * ASP)]
          const at = (p) => [(g.m ? g.xr - (p[0] + 1) / 2 * (g.xr - g.xl) : g.xl + (p[0] + 1) / 2 * (g.xr - g.xl)), g.yb + (p[1] + 1) / 2 * (g.yt - g.yb)]
          for (const [key, bone] of [['core', t.bones.core], ['tipL', t.bones.handR], ['tipR', t.bones.handL]]) { // 2D arm L is the model's R
            if (!bone) continue
            const j = toJ(...at(bone))
            if (Number.isFinite(j[0]) && Number.isFinite(j[1])) J[key] = j
          }
        }
        const solid = FX && f.k === 'boss'
        f.en.def.fx(st, solid ? FX.flat(f) : f, J, g.m, (e.pose.al ?? 1) * f.fade)
        if (solid) { const x = state.fx.get(f); FX.glows(st, f, x?.hands); fxQuad(st, x) }
      }
      if (!f.dead && !f.d.boss && (f.hurt || f.culprit) && !st.ui?.foeLabels) { // the small HP bar, as drawFoe draws it
        const [nx, ny] = st.ground(g.X, f.z), k2 = st.K * st.proj(f.z) * f.size
        const y = ny + 610 * k2 * ASP - Math.min(0, e.y + (e.pose.py || 0) + Math.min(0, e.pose.drop || 0)) * k2 * ASP
        const w = 150 * k2, h = 0.008
        st.bb(4)
        st.quad(nx - w - 0.003, y - 0.005, nx + w + 0.003, y + h + 0.005, [0, 0, 1, 1], [0, 0, 0, 0.7])
        st.quad(nx - w, y, nx - w + 2 * w * f.hp / f.max, y + h, [0, 0, 1, 1], f.culprit ? [1, 0.25, 0.2, 1] : [0.95, 0.72, 0.2, 1])
      }
    } catch (err) { say('back to 2D cards', err); K.bad = true; try { Stage0.drawFoe.call(st, f, flip, a) } catch {} } finally { state.busy = false }
  }

  /** Root burst: the field asks for its stone spike, the 3D root of the same place answers. */
  function solid3(q) {
    if (!q.spike || !FX || state.busy || !KIND.imp.ok || this.constructor !== Stage) return Stage0.solid3.call(this, q)
    let own = null
    for (const f of this.foes) if (f.k === 'imp' && f.roots) for (const o of f.roots) if (o.x === q.x && o.z === q.z) own = o
    try { if (own && state.T !== this.T) build(this, this.gl) } catch (err) { say('roots stay 2D', err); own = null }
    const t = own && state.fx.get(own)
    if (t?.quad) { this.blob(q.x, q.z, 150, 0.5); fxQuad(this, t, 1 - this.dark * 0.3) } // dims a little with the scene; still a warning to read
    else return Stage0.solid3.call(this, q)
  }

  await Promise.all(kinds.map(load))
  state.ready = true
  const set = (on) => { Stage.prototype.drawFoe = on ? drawFoe : Stage0.drawFoe; Stage.prototype.solid3 = on ? solid3 : Stage0.solid3; state.T = -1 }
  set(true)
  setTimeout(prime, 0)
  /* Handle for the workshop and the tests: switch the bodies without reloading, and read what was drawn. */
  window.FOES3D = {
    kinds, state, tile: (f) => state.tiles.get(f), fx: (o) => state.fx.get(o), atlas: () => [R.domElement.width, R.domElement.height],
    off: () => set(false), on: () => set(true), png: () => R.domElement.toDataURL('image/png'),
    geo: (f, st) => { const g = geom(st, f); return g && { m: g.m, k: +g.k.toFixed(4), al: +g.al.toFixed(3), box: g.box.hw, X: +g.X.toFixed(1), gy: +g.gy.toFixed(4), xl: +g.xl.toFixed(3), xr: +g.xr.toFixed(3), yt: +g.yt.toFixed(3), yb: +g.yb.toFixed(3) } },
  }
}
