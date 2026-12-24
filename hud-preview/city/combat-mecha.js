/* COMBAT 3D (Lumora Fields → Lumora Behemoth) — niru pola city-mecha.js.
 * Override Stage.prototype.drawHero supaya hero 3D (mecha-lab + combat-pose + combat-fx)
 * digambar ing kanvas Three.js transparan offscreen, banjur ditempel ing Z-sort stage.js.
 * Ora ngganggu City (city-mecha.js) lan file bengkel-3d / motion-lab tetep utuh. */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mecha, WORN } from '../mecha-lab/mecha.js'
import { combatPose } from '../motion-lab/combat-pose.js'
import { combatFx, tint } from '../motion-lab/combat-fx.js'
import { inkWidth } from '../mecha-lab/gear3d.js'

const { Stage } = window.ArcadeStage
const ASP = window.ArcadeCity?.ASP || 16 / 9
const Stage0 = { drawHero: Stage.prototype.drawHero }
const { clamp } = THREE.MathUtils

const BOX = { w: 4.8, up: 3.1, dn: 0.7 }
const H = BOX.up + BOX.dn
const UNIT = 680 / 1.93
const SWORD1 = { sword1: 'sword1a', sword2: 'sword1b', sword3: 'sword1c', sword4: 'sword1d' }
const SHIELD = { s1: 'shield1', s2: 'shield32', s3: 'shield55' }
const tierOf = (id) => (/^(lv|tc|rg)(\d+)$/.exec(id || '') || [])[2] || false
const weapon3d = (id) => (!id || id === 'none' ? false : SWORD1[id] || id)
const shield3d = (id) => (!id || id === 'none' ? false : SHIELD[id] || false)

let shared = null
let bootPromise = null

function createStudio() {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true })
  R.outputColorSpace = THREE.SRGBColorSpace
  R.toneMapping = THREE.ACESFilmicToneMapping
  R.toneMappingExposure = 1.04
  R.setClearColor(0, 0)
  R.shadowMap.enabled = true
  R.setPixelRatio(1)

  const S = new THREE.Scene()
  S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture
  S.environmentIntensity = 0.58

  const key = new THREE.DirectionalLight(0xfff1e0, 1.7)
  key.position.set(2.4, 4.8, 3.8)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 3, bottom: -1 })
  key.shadow.bias = -0.0005
  key.shadow.normalBias = 0.02
  const rim = new THREE.DirectionalLight(0xb8a2ff, 1.55)
  rim.position.set(-3, 2, -3)
  const cool = new THREE.DirectionalLight(0x9ab4ff, 0.85)
  cool.position.set(-3, 2.5, 2.5)
  S.add(key, rim, cool)

  const cam = new THREE.OrthographicCamera(-BOX.w / 2, BOX.w / 2, BOX.up, -BOX.dn, 0.1, 20)
  cam.position.set(0, 0.75, 8)
  cam.lookAt(0, 0.45, 0)
  cam.updateMatrixWorld()
  return { R, S, cam, w: 0, h: 0 }
}

function boot() {
  if (bootPromise) return bootPromise
  bootPromise = (async () => {
    const st = createStudio()
    const M = await mecha({ bodies: ['warrior'] })
    const P = combatPose(M)
    st.S.add(P.outer)
    const FX = combatFx(st.S)
    FX.warm(st.R, st.S, st.cam)
    shared = { st, M, P, FX, gearSig: '', syncing: false, lastFrame: -1, oldW: null, seen: null, texMap: new WeakMap() }
    return shared
  })().catch((err) => {
    console.error('[combat-mecha] init failed, using 2D hero fallback:', err)
    bootPromise = null
    return null
  })
  return bootPromise
}

function upload(gl, tex, cv) {
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv)
}

async function syncGear(ctx, equip) {
  if (!equip || ctx.syncing) return
  const sig = JSON.stringify({
    h: equip.helmet, a: equip.armor, p: equip.pants,
    g: equip.gloves, b: equip.boots, w: equip.weapon, s: equip.shield,
  })
  if (sig === ctx.gearSig) return
  ctx.syncing = true
  try {
    const { M } = ctx
    const on = {}
    for (const s of WORN) on[s] = tierOf(equip[s])
    const sets = [...new Set(Object.values(on).filter(Boolean))]
    await Promise.all(sets.map((id) => M.need(id, 'warrior')))
    for (const s of WORN) M.on[s] = on[s]
    const wid = weapon3d(equip.weapon)
    const sid = shield3d(equip.shield)
    if (wid) await M.wield(wid)
    else M.on.weapon = false
    if (sid) await M.wield(sid)
    else M.on.shield = false
    M.dress()
    ctx.weaponId = wid || ''
    ctx.gearSig = sig
  } catch (err) {
    console.warn('[combat-mecha] gear sync skip:', err)
  } finally {
    ctx.syncing = false
  }
}

Object.assign(Stage.prototype, {
  drawHero() {
    // Only override Stage (Lumora Fields), leave City to city-mecha.js
    if (!this.on || this.constructor !== Stage) return Stage0.drawHero.call(this)

    // Only replace Arctron warrior lead hero; fall back to 2D for others or while loading
    const isWarrior = (this.cls || 'warrior') === 'warrior'
    if (!isWarrior) return Stage0.drawHero.call(this)
    if (!shared) {
      boot()
      return Stage0.drawHero.call(this)
    }

    const ctx = shared
    const { st, P, FX } = ctx
    syncGear(ctx, this.equip)

    const k = this.K * this.proj(this.z) * UNIT * (this.hs || 1)
    const need = Math.max(256, k * H * ASP * this.H / 2)
    const size = Math.min(896, Math.ceil(need * 1.15 / 64) * 64)
    const rw = Math.round(size * BOX.w / H)

    // Re-render 3D hero once per stage tick (prevents redundant renders across Z passes)
    if (ctx.lastFrame !== this.T) {
      ctx.lastFrame = this.T
      const pose = this.pose || {}
      P.apply(pose, 0, 1)
      // Keep hero centered inside the transparent capture box
      P.outer.position.set(0, P.outer.position.y, 0)

      // Drive procedural 3D FX from current stage move
      const w = P.weapon()
      w.tint = tint(ctx.weaponId)
      w.vx = ctx.oldW ? w.x - ctx.oldW.x : 0
      w.move = w.b && ctx.oldW?.b ? w.b.clone().sub(ctx.oldW.b) : new THREE.Vector3(1, 0, 0)
      if (w.move.lengthSq() < 1e-6) w.move.set(1, 0, 0)
      const mv = this.mv
      const f = this.f || 0
      const evId = mv && `${mv.name}:${f}`
      if (mv && evId !== ctx.seen) {
        ctx.seen = evId
        if (w.b && mv.trail && f > mv.trail[0] - 1 && f <= mv.trail[1] + 1) FX.cut(w, mv.thrust)
        else FX.stopCut()
        const foePos = new THREE.Vector3(1.15, 0.9, 0)
        FX.events(mv, f, w, foePos, ctx.weaponId)
      } else if (!mv) {
        FX.stopCut()
        ctx.seen = null
      }
      FX.tick(this.stop > 0 ? 0.35 : 1, w)
      FX.draw(tint(ctx.weaponId), st.cam)
      if (w.b || w.muzzle) ctx.oldW = w

      inkWidth.value = clamp(0.8 / (size / H), 0.0035, 0.007)
      if (st.w !== rw || st.h !== size) st.R.setSize(st.w = rw, st.h = size, false)
      st.R.render(st.S, st.cam)

      let tex = ctx.texMap.get(this.gl)
      if (!tex) {
        tex = this.gl.createTexture()
        this.gl.bindTexture(this.gl.TEXTURE_2D, tex)
        this.params(this.gl.LINEAR)
        ctx.texMap.set(this.gl, tex)
      }
      upload(this.gl, tex, st.R.domElement)
    }

    const tex = ctx.texMap.get(this.gl)
    if (!tex) return Stage0.drawHero.call(this)

    // Draw contact shadow + Z-sorted 3D hero quad inside Stage's WebGL2 scene
    const X = this.wx
    const m = this.dir < 0 ? 1 : 0
    this.blob(X + this.dir * (this.pose?.hx || 0) * 0.5, this.z, 230 * (this.hs || 1), 0.8)
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.vb)
    const [gx, gy] = this.ground(X, this.z)
    const hw = (BOX.w / 2) * k
    const uv = m ? [1, 0, 0, 1] : [0, 0, 1, 1]
    this.card(0, tex)
    this.quad(gx - hw, gy - BOX.dn * k * ASP, gx + hw, gy + BOX.up * k * ASP, uv, [1, 1, 1, 1])
  },
})
