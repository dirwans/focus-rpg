import { useEffect, useRef, useState } from 'react'

/* 3D stage of the character-create screen. The canvas fills the whole screen behind the HUD, so no weapon or limb is
 * ever cut off; the hero is framed in the free space that `focus` marks. She holds the class's weapon in its idle,
 * and every new value of `attack` plays one attack. Characters are cached per race.
 * Arctron (mecha) and Celestra only; Bionex has no 3D body yet and keeps the 2D pilot sprite. */

const CACHE = {}

async function load(race) {
  if (CACHE[race]) return CACHE[race]
  const THREE = await import('three')
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js')
  const C = { THREE, RoomEnvironment }
  if (race === 'celestra') {
    const [{ celestra }, { hair }, { CLASSES }, { gear, SLOTS }, { wield }, { weapon }, { makeSculpted }, { finisherFx }, { sentinelFx }, { oracleFx }, { arcanistFx }] = await Promise.all([
      import('../chars/celestra/celestra.js'),
      import('../chars/celestra/hair.js'),
      import('../chars/celestra/poses.js'),
      import('../chars/celestra/gear/gear.js'),
      import('../../hud-preview/celestra-lab/arms.js'),
      import('../../hud-preview/celestra-lab/props.js'),
      import('../chars/mecha/weapons/sculpted.js'),
      import('../../hud-preview/celestra-lab/finisher-fx.js'),
      import('../../hud-preview/celestra-lab/sentinel-fx.js'),
      import('../../hud-preview/celestra-lab/oracle-fx.js'),
      import('../../hud-preview/celestra-lab/arcanist-fx.js'),
      import('../../hud-preview/celestra-lab/pathfinder-combo.js'),
    ])
    Object.assign(C, { kind: 'celestra', hairFn: hair, CLASSES, gearFn: gear, SLOTS, made: {} })
    C.M = await celestra('female')
    /** One weapon into her hand, as in the Sanctuary: a bow rides on the Lab's bow hold, the rest comes from arms.js. */
    C.hold = async (M, S, id) => {
      if (!id.startsWith('bow')) return wield(id, M)
      const held = weapon('bow', M, new THREE.Group()), bow = await makeSculpted(id, { from: '/hud-preview/gen3d-test/weapons/try-real/', line: false, glow: 1.15 })
      for (const c of held.group.children) c.visible = false
      bow.rotation.y = -Math.PI / 2; held.group.add(bow) // the group already rides in her hand
      return held
    }
    /** The class's own attack effects (arrows, blade light, bolts, rings), as in the field. */
    C.fx = (name, M, group, carried) => {
      const found = (k) => carried.find((c) => c[k])
      const fx = name === 'Pathfinder' ? finisherFx(M, group) : name === 'Sentinel' ? sentinelFx(M, group, { sword: () => found('ends')?.ends(), point: () => found('point')?.point(), rim: () => found('rim')?.rim() })
        : name === 'Oracle' ? oracleFx(M, group, () => found('tip')) : arcanistFx(M, group)
      group.traverse((o) => { if (o.type === 'GridHelper' || o.material?.color?.getHex?.() === 0x8a3b42) o.material.visible = false }) // the workshop's dummy and floor grid
      return fx
    }
  } else {
    const { mecha, BODY, WORN } = await import('../chars/mecha/mecha.js')
    Object.assign(C, { kind: 'mecha', BODY, WORN })
    C.M = await mecha({ bodies: [], first: false }) // every clip: the guard, sword combo and firing are shown here
  }
  return (CACHE[race] = C)
}

export default function CharStage3D({ race, job, set = '1', weapon = '', shield = '', attack = 0, focus }) {
  const cvRef = useRef(null)
  const props = useRef({})
  props.current = { job, set, weapon, shield }
  const api = useRef({})
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    let dead = false
    const cv = cvRef.current
    if (!cv) return
    setErr(''); setBusy(true)
    load(race).then((C) => {
      if (dead || !cvRef.current) return
      const { THREE } = C
      const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true })
      R.outputColorSpace = THREE.SRGBColorSpace
      R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05
      R.shadowMap.enabled = true
      const S = new THREE.Scene()
      S.environment = new THREE.PMREMGenerator(R).fromScene(new C.RoomEnvironment(), 0.04).texture
      S.environmentIntensity = 0.55
      const cel = C.kind === 'celestra'
      const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 80)
      const orb = { e: 0.1, d: 4.2, cy: 1.0 }
      let angle = 0.3, home = null, turned = null, held = null, tall = 2
      const at0 = { x: 0, z: 0 } // where she stands now: a combo walks forward, and the view goes with her
      const place = () => {
        cam.position.set(at0.x + Math.sin(angle) * Math.cos(orb.e) * orb.d, orb.cy + Math.sin(orb.e) * orb.d, at0.z + Math.cos(angle) * Math.cos(orb.e) * orb.d)
        cam.lookAt(at0.x, orb.cy, at0.z)
      }
      /** Aim the lens so the hero stands in the middle of the free space, filling most of its height. */
      const frame = () => {
        const box = cv.getBoundingClientRect(), gap = focus?.current?.getBoundingClientRect() || box
        const w = box.width, h = box.height
        if (!w || !h) return
        cam.aspect = w / h
        const lens = 2 * Math.tan((cam.fov * Math.PI / 180) / 2) // fill the height, but stay narrow enough not to reach far under the side panels
        orb.d = tall / lens * Math.max(1 / (0.84 * gap.height / h), 1 / (1.25 * gap.width / w * cam.aspect))
        cam.setViewOffset(w, h, w / 2 - (gap.left - box.left + gap.width / 2), h / 2 - (gap.top - box.top + gap.height * 0.5), w, h)
      }
      /** Measured on the body alone, before anything is in the hands, so a long staff does not shrink her.
       * The four Celestra classes share one height and stand on the floor, so they share one framing: a measured box
       * would count the hidden meshes of other gear and move her differently in every class. */
      const fit = () => {
        if (cel) { tall = 1.9; orb.cy = tall / 2; return frame() }
        S.updateMatrixWorld(true)
        const box = new THREE.Box3().setFromObject(C.M.hero)
        if (!box.isEmpty()) { tall = Math.max(0.6, box.max.y - box.min.y); orb.cy = (box.max.y + box.min.y) / 2 }
        frame()
      }
      const key = new THREE.DirectionalLight(0xfff1e0, 1.7); key.position.set(2.2, 4.5, 3.5); key.castShadow = true
      key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 2.6, bottom: -1 })
      key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02
      const rim = new THREE.DirectionalLight(cel ? 0xffd27a : 0xff6a2a, 1.5); rim.position.set(-3, 2, -3)
      const cool = new THREE.DirectionalLight(cel ? 0x6fa2e6 : 0x9ab4ff, 0.8); cool.position.set(-3, 2.5, 2.5)
      S.add(key, rim, cool)
      // Thin additive glow disk on the floor under the feet, tinted by faction
      const dcv = document.createElement('canvas')
      dcv.width = dcv.height = 256
      const dtx = dcv.getContext('2d')
      const tint = cel ? '255,210,122' : '255,106,42'
      const dgrad = dtx.createRadialGradient(128, 128, 0, 128, 128, 128)
      dgrad.addColorStop(0, `rgba(${tint},0.5)`)
      dgrad.addColorStop(0.45, `rgba(${tint},0.16)`)
      dgrad.addColorStop(1, 'rgba(0,0,0,0)')
      dtx.fillStyle = dgrad
      dtx.fillRect(0, 0, 256, 256)
      const disk = new THREE.Mesh(
        new THREE.CircleGeometry(1.15, 48),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dcv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
      )
      disk.rotation.x = -Math.PI / 2
      disk.position.y = 0.015
      S.add(disk)
      S.add(C.M.hero, key.target)
      C.M.hero.visible = false // not before she is dressed and posed
      const bone = {}
      C.M.hero.traverse((o) => { if (o.isBone) bone[o.name.replace(/^mixamorig:?/, '')] ??= o })
      const up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Quaternion(), W = new THREE.Quaternion()
      /** Turn one bone so that its child lies in direction `to`. */
      const aim = (b, child, to) => {
        b.updateWorldMatrix(true, true)
        E.setFromMatrixPosition(child.matrixWorld).sub(P.setFromMatrixPosition(b.matrixWorld)).normalize()
        Q.setFromUnitVectors(E, to.normalize()).multiply(b.getWorldQuaternion(W))
        b.quaternion.copy(b.parent.getWorldQuaternion(W).invert()).multiply(Q)
      }
      const side = new THREE.Vector3(), fwd = new THREE.Vector3(), to = new THREE.Vector3(), face = new THREE.Vector3(), now = new THREE.Vector3()
      /* A shield as it is really carried: the forearm lies flat on its back, held by a leather strap, and the hand
       * closes on the handle. How deep the plate sits is measured from the armour she wears, not guessed. */
      const strap = new THREE.Group(), leather = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.8, metalness: 0.05, side: THREE.DoubleSide })
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), leather)
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.012), new THREE.MeshStandardMaterial({ color: 0xaab0b8, metalness: 0.9, roughness: 0.3 }))
      strap.add(band, buckle); strap.visible = false; S.add(strap)
      const seats = new Map() // shield → { depth, radius }, measured once for each dressing
      const A = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3(), along = new THREE.Vector3()
      const measure = (o) => {
        const depths = [], girth = [], plate = o.gun.plate, long = along.copy(B).sub(A).length()
        along.divideScalar(long)
        C.M.hero.traverse((m) => {
          const at = m.isMesh && m.geometry.attributes.position
          if (!at || m.material?.side === THREE.BackSide || m.material?.visible === false) return
          for (let q = m; q; q = q.parent) if (!q.visible || q === o) return
          for (let i = 0; i < at.count; i += 2) {
            if (m.isSkinnedMesh) m.getVertexPosition(i, V); else V.fromBufferAttribute(at, i)
            V.applyMatrix4(m.matrixWorld).sub(A)
            const t = V.dot(along)
            if (t < long * 0.25 || t > long * 1.15) continue
            const off = Math.sqrt(Math.max(0, V.lengthSq() - t * t))
            if (off > 0.17) continue
            if (Math.abs(t - long * 0.62) < 0.03) girth.push(off)
            depths.push(o.worldToLocal(V.add(A)).z)
          }
        })
        let back = 1
        plate.traverse((m) => { const at = m.isMesh && m.geometry.attributes.position; if (!at || m.material?.side === THREE.BackSide) return; for (let i = 0; i < at.count; i++) if (Math.hypot(at.getX(i), at.getY(i)) < 0.14) back = Math.min(back, at.getZ(i)) })
        const top = (list, k, none) => list.length ? list.sort((x, y) => x - y)[Math.floor((list.length - 1) * k)] : none
        return { depth: top(depths, 0.97, 0.08) - (back < 1 ? back : -0.05) + 0.006, radius: top(girth, 0.9, 0.07) + 0.006 }
      }
      const seat = (rest) => {
        let shield = null
        C.M.hero.traverse((o) => { if (o.gun?.shield && o.visible) shield = o })
        strap.visible = !!shield
        if (!shield) return
        C.M.hero.updateMatrixWorld(true)
        A.setFromMatrixPosition(bone.LeftForeArm.matrixWorld); B.setFromMatrixPosition(bone.LeftHand.matrixWorld)
        let m = seats.get(shield)
        if (!m) seats.set(shield, m = measure(shield))
        const plate = shield.gun.plate, grip = plate.parent.children.find((c) => c !== plate && c.children.length === 3)
        plate.position.z = m.depth
        if (grip) { const [, legs, pad] = grip.children; legs.scale.z = Math.max(0.01, m.depth - 0.05); pad.visible = false }
        if (rest) { // point straight down, the forearm crossing the upper third
          shield.updateWorldMatrix(true, false)
          P.set(0, 1, 0).applyQuaternion(shield.getWorldQuaternion(W).invert())
          plate.rotation.z = Math.atan2(-P.x, P.y)
          P.z = 0; P.normalize()
          E.copy(A).lerp(B, 0.6); shield.worldToLocal(E)
          plate.position.x = E.x - P.x * 0.13; plate.position.y = E.y - P.y * 0.13
        }
        along.copy(B).sub(A).normalize()
        strap.position.copy(A).lerp(B, 0.62); strap.quaternion.setFromUnitVectors(up, along)
        band.scale.set(m.radius, 0.045, m.radius)
        // the buckle sits on the outer side of the band, away from the plate
        V.setFromMatrixPosition(plate.matrixWorld).sub(strap.position); V.addScaledVector(along, -V.dot(along)).normalize().negate()
        V.applyQuaternion(Q.copy(strap.quaternion).invert())
        buckle.position.copy(V).multiplyScalar(m.radius + 0.006); buckle.lookAt(E.set(0, 0, 0)); buckle.quaternion.setFromUnitVectors(E.set(0, 0, 1), V)
      }
      /** The Arctron Warrior at rest stands tall like a knight: feet apart, the left one forward, the sword out on
       * the right with its point raised. `tip` = where the point of the blade is, seen from the hand. */
      let tip = null
      const knight = () => {
        C.M.hero.updateMatrixWorld(true)
        side.setFromMatrixPosition(bone.LeftArm.matrixWorld).sub(P.setFromMatrixPosition(bone.RightArm.matrixWorld)).setY(0).normalize()
        fwd.crossVectors(side, up)
        aim(bone.LeftUpLeg, bone.LeftLeg, dir(to, [0.14, -1, 0.14])); aim(bone.LeftLeg, bone.LeftFoot, dir(to, [0.14, -1, 0.02]))
        aim(bone.RightUpLeg, bone.RightLeg, dir(to, [-0.17, -1, -0.08])); aim(bone.RightLeg, bone.RightFoot, dir(to, [-0.15, -1, -0.1]))
        aim(bone.RightArm, bone.RightForeArm, dir(to, [-0.5, -1, 0]))
        aim(bone.RightForeArm, bone.RightHand, dir(to, [-0.35, -0.3, 0.9]))
        bone.RightHand.updateWorldMatrix(true, true)
        if (!tip) { // the farthest point of anything in that hand is the point of the blade
          let far = 0.4
          P.setFromMatrixPosition(bone.RightHand.matrixWorld)
          bone.RightHand.traverse((m) => {
            const at = m.isMesh && m.geometry.attributes.position
            if (!at) return
            for (let o = m; o !== bone.RightHand; o = o.parent) if (!o.visible) return
            for (let i = 0; i < at.count; i += 2) { E.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); const d = E.distanceTo(P); if (d > far) { far = d; tip = bone.RightHand.worldToLocal(E.clone()) } }
          })
        }
        if (tip) {
          E.copy(tip).applyMatrix4(bone.RightHand.matrixWorld).sub(P.setFromMatrixPosition(bone.RightHand.matrixWorld)).normalize()
          Q.setFromUnitVectors(E, dir(to, [-0.75, 0.75, 0.45]).normalize()).multiply(bone.RightHand.getWorldQuaternion(W))
          bone.RightHand.quaternion.copy(bone.RightHand.parent.getWorldQuaternion(W).invert()).multiply(Q)
        }
      }
      /** Poses the shield arm. Each direction is [outward from the body, up, forward]: upper arm, forearm, and the way the plate looks. */
      const dir = (v, [o, u, f]) => v.set(0, u, 0).addScaledVector(side, o).addScaledVector(fwd, f)
      const guard = (upper, fore, look) => {
        let plate = null
        C.M.hero.traverse((o) => { if (o.gun?.shield && o.visible) plate = o })
        if (!plate) return
        C.M.hero.updateMatrixWorld(true)
        side.setFromMatrixPosition(bone.LeftArm.matrixWorld).sub(P.setFromMatrixPosition(bone.RightArm.matrixWorld)).setY(0).normalize()
        fwd.crossVectors(side, up)
        aim(bone.LeftArm, bone.LeftForeArm, dir(to, upper))
        aim(bone.LeftForeArm, bone.LeftHand, dir(to, fore))
        // roll the forearm until the back of the hand, which carries the plate, looks that way
        bone.LeftForeArm.updateWorldMatrix(true, true)
        const axis = to.normalize()
        face.set(0, 0, -1).applyQuaternion(plate.parent.getWorldQuaternion(W))
        face.addScaledVector(axis, -face.dot(axis)).normalize()
        dir(now, look).addScaledVector(axis, -now.dot(axis)).normalize()
        const roll = Math.atan2(E.crossVectors(face, now).dot(axis), face.dot(now))
        Q.setFromAxisAngle(axis, roll).multiply(bone.LeftForeArm.getWorldQuaternion(W))
        bone.LeftForeArm.quaternion.copy(bone.LeftForeArm.parent.getWorldQuaternion(W).invert()).multiply(Q)
      }

      /** The canvas is see-through, so an additive glow must add light only: left as it is it also adds cover, and
       * the black parts of a blade trail or ring are painted as solid black over the screen behind. */
      const glow = (o) => {
        const m = o.material
        if (m?.blending !== THREE.AdditiveBlending) return
        Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })
      }

      let H = null, made = null, hStyle = null, seq = 0, chain = Promise.resolve()
      let cls = null, idle = 'Stand', hit = null, fx = null, left = 0 // left = seconds of attack still to play
      const carried = [], groups = {}
      const rest = () => { left = 0; if (cel) C.M.act && (C.M.act.timeScale = 1); C.M.play(idle, 0.25) }
      /** Dress the cached body for the current props, one change at a time; only the newest one counts. */
      const apply = () => { const my = ++seq; return (chain = chain.catch(() => {}).then(() => my === seq && run(my))) }
      const run = async (my) => {
        const { job: j, set: tier, weapon: wp, shield: sh } = props.current
        const M = C.M
        if (dead || !cvRef.current) return
        left = 0
        if (!cel) {
          const id = C.BODY[j] ? j : 'warrior'
          if (M.cls !== id) M.setBody(id)
          await M.need(tier, id)
          if (dead || my !== seq) return
          C.WORN.forEach((s) => { M.on[s] = tier })
          await M.wield(false) // empty hands first, then what was picked
          M.dress(); M.play('Stand'); fit()
          if (wp) await M.wield(wp); else M.on.weapon = false
          if (sh) await M.wield(sh)
          M.dress()
          // a gunner waits in the crouched guard; the Warrior stands tall, posed by knight()
          idle = wp && id !== 'warrior' ? 'Idle_10' : 'Stand'
          tip = null; seats.clear()
          hit = !wp ? null : /^(gun|launcher)/.test(wp) ? 'Firing Rifle' : 'One Hand Sword Combo'
          rest()
          return
        }
        const c = C.CLASSES.find((x) => x.id.toLowerCase() === j) || C.CLASSES[0]
        await M.face(c.face)
        if (dead || my !== seq) return
        M.build(c.build)
        if (!H || hStyle !== c.hair) { H?.drop(); H = C.hairFn(c.hair, M, S, c.color); hStyle = c.hair }
        const key = c.id.toLowerCase() + tier
        C.made[key] ??= await C.gearFn(key, M)
        if (dead || my !== seq) return
        for (const k in C.made) if (k !== key) C.made[k].wear([])
        made = C.made[key]
        seats.clear()
        made.wear(C.SLOTS)
        made.reset?.()
        S.traverse((o) => { if (o.isSkinnedMesh && o.geometry.attributes.ink && o.material.type === 'MeshStandardMaterial') made.tuck(o) })
        for (const w of carried.splice(0)) w.drop()
        idle = c.id === 'Sentinel' ? 'Sentinel_Idle' : c.id + '_Stand'
        M.snap(idle, 0); fit() // snap, no blend: blending from the last pose leaves her bent for a moment
        for (const id of [wp, sh]) if (id) carried.push(await C.hold(M, S, id))
        cls = c.id; hit = cls + '_Combo'; M.bake(hit)
        for (const k in groups) groups[k].visible = k === cls
        fx = groups[cls]?.userData.fx || null
        M.snap(idle, 0)
      }

      const swing = () => {
        if (!hit) return
        if (cel) {
          if (!groups[cls]) { const g = groups[cls] = new THREE.Group(); S.add(g); g.userData.fx = C.fx(cls, C.M, g, carried) }
          fx = groups[cls].userData.fx
        }
        const a = C.M.play(hit, 0.12)
        if (!a) return
        a.reset().play()
        left = a.getClip().duration
      }

      // Swipe or drag turns the view; from the first touch the idle sway stops, so it stays where it was left.
      cv.onpointerdown = (e) => { held = e.clientX; turned ??= angle; cv.setPointerCapture(e.pointerId) }
      cv.onpointermove = (e) => { if (held === null) return; turned -= (e.clientX - held) * 0.012; held = e.clientX }
      cv.onpointerup = cv.onpointercancel = () => { held = null }

      let seen = ''
      const size = () => {
        const w = cv.clientWidth, h = cv.clientHeight
        if (!w || !h) return
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        const gap = focus?.current?.getBoundingClientRect()
        const now = [w, h, dpr, gap?.left, gap?.width, gap?.top, gap?.height].join()
        if (now === seen) return
        seen = now
        R.setPixelRatio(dpr); R.setSize(w, h, false); frame()
      }
      const clock = new THREE.Clock(), a = new THREE.Vector3(), c = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3()
      let flip = false
      const at = (bone) => bone.getWorldPosition((flip = !flip) ? l : r)
      // pose() eases toward lifts[now]; while `now` is unset that is undefined and ground would latch NaN forever.
      if (!cel) C.M.play('Stand')
      R.setAnimationLoop(() => {
        const dt = Math.min(0.05, clock.getDelta())
        size()
        // A fighting stance stands sideways: the camera finds where chest and hips point, so the face stays in view.
        if (left <= 0) {
          const b = C.M.bones, side = a.copy(at(b.LeftArm)).sub(at(b.RightArm)).normalize().add(c.copy(at(b.LeftUpLeg)).sub(at(b.RightUpLeg)).normalize())
          const facing = Math.atan2(-side.z, side.x)
          home = home === null ? facing : home + Math.atan2(Math.sin(facing - home), Math.cos(facing - home)) * Math.min(1, dt * 3)
        }
        angle = turned ?? (home ?? 0) + 0.3 + 0.25 * Math.sin(clock.elapsedTime * 0.35)
        place()
        if (left > 0) {
          const rate = cel && fx ? fx.rate(C.M.now, C.M.act.time) : 1
          if (cel) C.M.act.timeScale = rate
          left -= dt * rate
          if (left <= 0) rest()
        }
        if (!cel) { C.M.mix.update(dt); if (left <= 0 && C.M.cls === 'warrior') { knight(); guard([0.4, -1, 0.2], [-0.75, 0, 0.65], [0.1, 0, 1]) } C.M.pose(); seat(left <= 0) } // forearm across, the plate in front of it
        else {
          C.M.update(dt)
          if (left <= 0) guard([0.4, -1, 0.2], [-0.75, 0, 0.65], [0.1, 0, 1]) // the same guard for the Sentinel
          const air = { speed: 0, wind: 0.6, soft: 1 }; H?.update(dt, air); made?.update?.(dt, air)
          for (const w of carried) w.update?.(C.M.now, C.M.act?.time ?? 0)
          seat(left <= 0)
          fx?.update(C.M.now, C.M.act?.time ?? 0)
        }
        C.M.hero.updateMatrixWorld(true)
        if (bone.Hips) {
          P.setFromMatrixPosition(bone.Hips.matrixWorld); at0.x = P.x; at0.z = P.z
          disk.position.x = P.x; disk.position.z = P.z
          key.position.set(P.x + 2.2, 4.5, P.z + 3.5); key.target.position.set(P.x, 0, P.z)
        }
        if (cel && bone.Head) { // a leap: step back until the head fits, and come in again after it
          const need = left > 0 ? Math.max(1.9, P.setFromMatrixPosition(bone.Head.matrixWorld).y + 0.45) : 1.9
          if (Math.abs(need - tall) > 0.005) { tall += (need - tall) * Math.min(1, dt * (need > tall ? 10 : 3)); orb.cy = tall / 2; frame() }
        }
        place()
        S.traverse(glow) // weapons and effects make their glowing parts at any time
        R.render(S, cam)
      })
      api.current = { apply, swing, stop: () => { R.setAnimationLoop(null); for (const w of carried.splice(0)) w.drop(); H?.drop(); C.M.hero.removeFromParent(); R.dispose() } }
      window.__charStage = { C, scene: S, camera: cam, renderer: R, apply }
      // BUILDING stays up until the first dressing lands, so the class step never flashes the bare body.
      apply().then(() => { if (!dead) { C.M.hero.visible = true; setBusy(false) } }, (e) => { if (!dead) { setErr(String(e?.message || e)); setBusy(false) } })
    }).catch((e) => { if (!dead) { setErr(String(e?.message || e)); setBusy(false) } })
    return () => { dead = true; api.current.stop?.(); api.current = {} }
  }, [race])

  useEffect(() => { api.current.apply?.()?.catch((e) => setErr(String(e?.message || e))) }, [job, set, weapon, shield])
  useEffect(() => { if (attack) api.current.swing?.() }, [attack])

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <canvas ref={cvRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'grab' }} />
      {(busy || err) && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Share Tech Mono', monospace", fontSize: 12, letterSpacing: '2px', color: '#cdd5e0', pointerEvents: 'none' }}>
          {err ? 'STAGE ERROR: ' + err : 'BUILDING…'}
        </div>
      )}
    </div>
  )
}
