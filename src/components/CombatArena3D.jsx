import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { useGameStore } from '../store/gameStore'
import { toMecha3DGear, weaponGrade } from '../lib/arcadeGearMap'
import './ArcadeArena.css'

const FRAME = 1000 / 60
const HOME = -430
const LIGHT = ['light', 'side', 'back', 'medium', 'side', 'diag']
const WORN = ['helmet', 'armor', 'pants', 'gloves', 'boots']
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * 3D Stage 1 combat arena (Opsi B): ONE Three.js WebGL canvas renders the 3D Arctron Warrior,
 * procedural combat FX, backdrop, floor, and the real enemy PNG billboard (mob.image).
 * Move timing, hits, hitstop, shake, and dark-frame cues come straight from src/arcade-rig/engine.js
 * running headlessly on a 1x1 offscreen canvas so damage/rewards remain 100% store-authoritative.
 */
class CombatDirector3D {
  constructor(rig, pop, onEnemyLoad) {
    this.rig = rig
    this.pop = pop
    this.onEnemyLoad = onEnemyLoad
    this.queue = []
    this.turn = 0
    this.now = null
    this.shown = null
    this.dying = false
    this.loading = false
  }

  get foeBusy() {
    const e = this.rig.e
    return !this.rig.enemy || e.clip === 'dead' || e.clip === 'spawn'
  }

  get heroFree() {
    const m = this.rig.mv
    return !m || m.home
  }

  push(fx) {
    if (fx.miss) this.pop('miss', 'MISS', this.foeAt())
    else if (fx.dmg > 0) this.queue.push({ type: 'atk', dmg: fx.dmg, crit: fx.crit, skill: fx.skill, kill: fx.kill })
    if (fx.dead) this.queue.push({ type: 'fall', dmg: fx.hurt })
    else if (fx.hurt > 0) this.queue.push({ type: fx.block ? 'guard' : 'hurt', dmg: fx.hurt })
    if (this.queue.length > 4) this.queue = this.queue.slice(-2)
  }

  foeAt() { return this.rig.screen(this.rig.e.x, -430) }
  heroAt() { return this.rig.screen(this.rig.x, -560) }

  onHit({ kind, at }) {
    const c = this.now
    if (kind !== 'dmg') {
      if (c) this.pop(kind === 'block' ? 'block' : 'hurt', `-${c.dmg.toLocaleString()}`, at)
      return
    }
    if (!c) return
    c.left--
    const part = c.left > 0
      ? Math.floor(c.dmg / c.hits)
      : c.dmg - Math.floor(c.dmg / c.hits) * (c.hits - 1)
    this.pop(c.crit ? 'crit' : 'dmg', part.toLocaleString(), at)
    if (c.kill && c.left <= 0) {
      Object.assign(this.rig.e, { air: 0, down: 0, spike: 0, y: 0, vy: 0 })
      this.rig.enemyPlay('dead')
      this.dying = true
    }
  }

  step(battle) {
    const { rig } = this
    const e = rig.e
    const mob = battle.currentMob

    if (mob?.image && !this.loading) {
      const gone = this.dying && (e.clip !== 'dead' || e.t > (this.queue.length ? 44 : 78))
      const killing = this.queue.some((q) => q.kill) || (this.now?.kill && this.now.left > 0)
      const stale = !this.dying && !killing && this.shown !== mob.image
      if (stale && this.shown && !this.heroFree) return
      if (gone || stale || !this.shown) {
        this.dying = false
        this.loading = true
        const src = mob.image
        Promise.all([
          rig.setEnemy({ src, name: mob.name, boss: battle.isBoss }),
          this.onEnemyLoad?.(src, battle.isBoss),
        ])
          .then(() => { this.shown = src })
          .catch((err) => { this.shown = src; console.warn('[CombatArena3D] enemy load failed:', err) })
          .finally(() => { this.loading = false })
      }
    }

    const next = this.queue[0]
    if (!next || this.loading || this.dying || rig.next || rig.stop) return

    if (next.type === 'atk') {
      if (this.foeBusy || e.down) return
      const mv = rig.mv
      const hits = mv?.hit || []
      if (mv && !mv.home && (mv.enemyHits || mv.gap == null || rig.f < hits[hits.length - 1] || !rig.canCancel())) return
      const M = rig.set.moves
      let name = next.kill ? 'heavy' : next.skill ? 'special' : next.crit ? 'diag' : LIGHT[this.turn++ % LIGHT.length]
      if (e.air && name === 'medium') name = 'side'
      if (!M[name]) name = 'light'
      if (!M[name]) { this.queue.shift(); return }
      this.queue.shift()
      this.now = { ...next, hits: M[name].hit.length, left: M[name].hit.length }
      rig.play(name)
      return
    }

    if (next.type === 'fall') {
      if (!this.heroFree || e.air || e.down || this.foeBusy) return
      this.queue.shift()
      this.now = next
      rig.play('fall')
      return
    }

    if (this.queue.length > 1 || this.foeBusy) {
      this.queue.shift()
      this.pop(next.type === 'guard' ? 'block' : 'hurt', `-${next.dmg.toLocaleString()}`, this.heroAt())
      return
    }
    if (!this.heroFree || e.air || e.down) return
    this.queue.shift()
    this.now = next
    rig.play(next.type)
  }
}

export default function CombatArena3D({ player, fallback }) {
  const stage = useRef(null)
  const layer = useRef(null)
  const combo = useRef(null)
  const live = useRef(null)
  const [state, setState] = useState('loading') // loading | ready | failed

  const gear3d = toMecha3DGear(player)
  const gearKey = gear3d ? JSON.stringify(gear3d) : ''
  const weapon = player?.equipment?.weapon
  const usable = !!gear3d && state !== 'failed'

  const wearRef = useRef(null)
  useEffect(() => {
    wearRef.current = async () => {
      const ctx = live.current
      if (!ctx || !gear3d) return
      const { M, rig } = ctx
      rig.setGrade(...weaponGrade(weapon))
      // Sync 2D headless rig slots (keeps weapon class move-set exact!)
      await Promise.all(
        Object.entries(gear3d.rigGear)
          .filter(([slot, id]) => rig.equip[slot] !== id)
          .map(([slot, id]) => rig.setGear(slot, id))
      )
      // Sync 3D armor sets
      const neededSets = new Set(WORN.map((s) => gear3d[s]).filter(Boolean))
      for (const id of neededSets) await M.need(id, 'warrior')
      for (const s of WORN) M.on[s] = gear3d[s] || false
      // Sync 3D weapon & shield
      if (gear3d.weapon) await M.wield(gear3d.weapon)
      else M.on.weapon = false
      if (gear3d.shield) await M.wield(gear3d.shield)
      else M.on.shield = false
      M.dress()
      rig.flashT = {}
      ctx.weaponId = gear3d.weapon || ''
    }
  })

  useEffect(() => {
    if (!usable) return undefined
    let dead = false
    let raf = 0
    let unsub = null
    let ro = null
    let rig = null
    let renderer = null
    let pmrem = null
    let offscreen = null
    let enemyTex = null
    let bgTex = null

    const box = stage.current
    const canvas = document.createElement('canvas')
    canvas.className = 'arcade-canvas'
    box.prepend(canvas)

    const fail = (err) => {
      if (!dead) {
        console.error('[CombatArena3D]', err)
        setState('failed')
      }
    }
    canvas.addEventListener('webglcontextlost', () => fail(new Error('WebGL context lost')))

    const pop = (kind, text, at) => {
      if (!layer.current || layer.current.childElementCount > 14) return
      const d = document.createElement('div')
      d.className = `arcade-pop ${kind}`
      d.textContent = text
      const w = box.clientWidth
      d.style.left = `${Math.max(40, Math.min(w - 40, at[0] + (Math.random() - 0.5) * 50))}px`
      d.style.top = `${Math.max(34, at[1])}px`
      layer.current.append(d)
      setTimeout(() => d.remove(), 800)
    }

    Promise.all([
      import('../arcade-rig/index.js'),
      import('../../hud-preview/mecha-lab/mecha.js'),
      import('../../hud-preview/motion-lab/combat-pose.js'),
      import('../../hud-preview/motion-lab/combat-fx.js'),
    ]).then(async ([{ Rig }, { mecha }, { combatPose }, { combatFx, tint }]) => {
      if (dead) return

      // 1. Headless timing/pose/hit engine (never calls rig.render() -> zero 2nd visible canvas)
      offscreen = document.createElement('canvas')
      offscreen.width = 1
      offscreen.height = 1
      const hooks = {}
      rig = new Rig(offscreen, hooks)
      rig.cls = 'warrior'
      if (reduced()) rig.opt.flash = false

      // 2. Single Three.js WebGL renderer
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.06
      renderer.shadowMap.enabled = true

      const scene = new THREE.Scene()
      scene.background = new THREE.Color(0x0d121d)
      pmrem = new THREE.PMREMGenerator(renderer)
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
      scene.environmentIntensity = 0.58

      const cam = new THREE.PerspectiveCamera(26, 16 / 9, 0.1, 60)
      cam.position.set(0, 1.85, 8.6)
      cam.lookAt(0, 1.05, 0)

      // Lighting
      const key = new THREE.DirectionalLight(0xfff1e0, 1.9)
      key.position.set(2.4, 5.2, 4.2)
      key.castShadow = true
      key.shadow.mapSize.set(1024, 1024)
      Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -2 })
      key.shadow.bias = -0.0005
      key.shadow.normalBias = 0.02
      const rim = new THREE.DirectionalLight(0xb8a2ff, 1.45)
      rim.position.set(-3, 2.2, -3)
      const cool = new THREE.DirectionalLight(0x8ec5ff, 0.85)
      cool.position.set(-3, 2.6, 2.5)
      scene.add(key, rim, cool)

      // Backdrop & Stage floor
      const texLoader = new THREE.TextureLoader()
      texLoader.setCrossOrigin('anonymous')
      bgTex = await texLoader.loadAsync('/assets/arctron/arctron_panel_bg.png').catch(() => null)
      if (bgTex) {
        bgTex.colorSpace = THREE.SRGBColorSpace
        const bgMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(16, 7.6),
          new THREE.MeshBasicMaterial({ map: bgTex, color: 0x8f9ab2 })
        )
        bgMesh.position.set(0, 2.2, -3.6)
        scene.add(bgMesh)
      }
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 7),
        new THREE.MeshStandardMaterial({ color: 0x1a2030, roughness: 0.88, metalness: 0.15 })
      )
      floor.rotation.x = -Math.PI / 2
      floor.receiveShadow = true
      const grid = new THREE.GridHelper(16, 48, 0x3b4d70, 0x222c42)
      grid.position.y = 0.002
      scene.add(floor, grid)

      // 3. Enemy Billboard Mesh (real mob.image PNG!)
      const enemyMat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide })
      const enemyMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), enemyMat)
      enemyMesh.position.set(1.6, 0.9, 0)
      enemyMesh.visible = false
      const enemyShadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.68, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 })
      )
      enemyShadow.position.set(1.6, 0.005, 0)
      scene.add(enemyShadow, enemyMesh)

      const loadEnemyBillboard = async (src, isBoss) => {
        const t = await texLoader.loadAsync(src)
        if (dead) { t.dispose(); return }
        t.colorSpace = THREE.SRGBColorSpace
        if (enemyTex) enemyTex.dispose()
        enemyTex = t
        enemyMat.map = t
        enemyMat.color.set(0xffffff)
        enemyMat.needsUpdate = true
        const img = t.image
        const ratio = img && img.height ? img.width / img.height : 1
        const h = isBoss ? 2.45 : 1.95
        enemyMesh.scale.set(ratio * h / 1.8, h / 1.8, 1)
        enemyMesh.userData.baseH = h
        enemyMesh.visible = true
      }

      // 4. 3D Arctron Warrior + Pose Driver + Procedural FX
      const M = await mecha({ bodies: ['warrior'] })
      if (dead) return
      const P = combatPose(M)
      scene.add(P.outer)
      const FX = combatFx(scene)

      const director = new CombatDirector3D(rig, pop, loadEnemyBillboard)
      hooks.hit = (h) => director.onHit(h)
      hooks.combo = (n) => {
        const c = combo.current
        if (!c) return
        c.classList.toggle('on', n > 1)
        if (n > 1) c.firstChild.textContent = n
      }

      const ctx = { M, P, FX, rig, director, weaponId: '' }
      live.current = ctx
      await wearRef.current()
      if (dead) return

      const resize = () => {
        const w = Math.max(1, box.clientWidth)
        const h = Math.max(1, box.clientHeight)
        const asp = Math.max(0.8, Math.min(2.2, w / h))
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
        renderer.setSize(w, h, false)
        cam.aspect = w / h
        cam.updateProjectionMatrix()
        rig.frame(Math.max(useGameStore.getState().battle.isBoss ? 1740 : 1600, 1057 * asp), asp)
      }
      resize()
      ro = new ResizeObserver(resize)
      ro.observe(box)
      FX.warm(renderer, scene, cam)

      unsub = useGameStore.subscribe((s, p) => {
        if (s.battle.fx && s.battle.fx !== p.battle.fx) director.push(s.battle.fx)
        if (s.battle.isBoss !== p.battle.isBoss) resize()
      })

      setState('ready')

      const sunBase = key.intensity
      const backBase = scene.background.clone()
      let last = performance.now()
      let acc = 0
      let oldW = null
      let seen = null
      let wasAir = false

      const loop = (t) => {
        if (dead) return
        raf = requestAnimationFrame(loop)
        acc = Math.min(acc + (t - last), 80)
        last = t

        let steps = 0
        let slow = 0
        const events = []
        while (acc >= FRAME) {
          acc -= FRAME
          director.step(useGameStore.getState().battle)
          rig.tick()
          const id = rig.mv && `${rig.f}:${rig.mv.name}`
          if (id && id !== seen) events.push([rig.mv, rig.f])
          seen = id
          if (wasAir && !rig.e.air && rig.e.down) FX.quake(enemyMesh.position.x, 0, tint(ctx.weaponId), 0.8)
          wasAir = !!rig.e.air
          slow += rig.stop > 0 ? 0.35 : 1
          steps++
        }

        const k = P.info.k
        if (steps) {
          P.apply(rig.pose, 0, steps)
          P.outer.position.x += (rig.x - HOME) * k - 0.9

          // Update enemy billboard from headless rig state
          const baseH = enemyMesh.userData.baseH || 1.95
          const ex = (rig.e.x - HOME) * k - 0.9
          const ey = Math.max(0, -rig.e.y * k) + baseH * 0.5 + (rig.e.clip === 'idle' ? Math.sin(t * 0.004) * 0.035 : 0)
          enemyMesh.position.set(ex, ey, 0)
          enemyShadow.position.x = ex
          enemyMesh.rotation.z = rig.e.down ? -1.15 : rig.e.air ? -0.35 : 0
          const flash = (rig.e.flash || 0) > 0
          enemyMat.color.set(flash ? 0xffffee : rig.e.clip === 'dead' ? 0x665566 : 0xffffff)
          enemyMat.opacity = rig.e.clip === 'dead' ? Math.max(0.15, 1 - (rig.e.t || 0) / 70) : 1

          // Update 3D FX
          const w = P.weapon()
          w.tint = tint(ctx.weaponId)
          w.vx = oldW ? w.x - oldW.x : 0
          w.move = w.b && oldW?.b ? w.b.clone().sub(oldW.b) : new THREE.Vector3(1, 0, 0)
          if (w.move.lengthSq() < 1e-6) w.move.set(1, 0, 0)
          const lastEv = events.length ? events[events.length - 1] : null
          if (lastEv) {
            const [mv, f] = lastEv
            if (w.b && mv.trail && f > mv.trail[0] - 1 && f <= mv.trail[1] + 1) FX.cut(w, mv.thrust)
            else FX.stopCut()
          }
          for (const [m, g] of events) FX.events(m, g, w, enemyMesh.position, ctx.weaponId)
          FX.tick(slow, w)
          if (w.b || w.muzzle) oldW = w
        }

        // Dramatic dark frame + micro screen shake
        const d = reduced() ? 0 : (rig.dark || 0)
        scene.environmentIntensity = 0.58 * (1 - 0.55 * d)
        key.intensity = sunBase * (1 - 0.6 * d)
        scene.background.copy(backBase).multiplyScalar(1 - 0.55 * d)
        FX.draw(tint(ctx.weaponId), cam)

        const j = reduced() ? 0 : Math.min(0.065, (rig.shake || 0) * 0.003)
        const sx = (Math.random() - 0.5) * j
        const sy = (Math.random() - 0.5) * j
        cam.position.set(sx, 1.85 + sy, 8.6)
        cam.lookAt(0, 1.05, 0)
        renderer.render(scene, cam)
      }
      raf = requestAnimationFrame(loop)
    }).catch(fail)

    return () => {
      dead = true
      cancelAnimationFrame(raf)
      unsub?.()
      ro?.disconnect()
      live.current = null
      rig?.dispose()
      enemyTex?.dispose()
      bgTex?.dispose()
      pmrem?.dispose()
      renderer?.dispose()
      canvas.remove()
      offscreen = null
    }
  }, [usable])

  useEffect(() => {
    if (state === 'ready') wearRef.current?.().catch((e) => console.error('[CombatArena3D]', e))
  }, [gearKey, weapon?.id, weapon?.uid, state])

  if (!usable) return fallback
  return (
    <div className="arcade-arena" ref={stage} data-state={state} role="img" aria-label="3D Battle">
      <div className="arcade-layer" ref={layer} aria-hidden="true" />
      <div className="arcade-combo" ref={combo} aria-hidden="true"><b />HIT</div>
    </div>
  )
}
