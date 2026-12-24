import { useEffect, useRef, useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { toRigGear, weaponGrade } from '../lib/arcadeGearMap'
import './ArcadeArena.css'

const FRAME = 1000 / 60
const LIGHT = ['light', 'side', 'back', 'medium', 'side', 'diag']
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Plays the store's battle events on the arcade rig. The store decides every number;
 * this only chooses which move shows it, so the fight here can never change rewards or HP.
 */
class Director {
  constructor(rig, pop) {
    this.rig = rig; this.pop = pop; this.queue = []; this.turn = 0; this.now = null; this.shown = null; this.ko = false
  }

  get foeBusy() { const e = this.rig.e; return !this.rig.enemy || e.clip === 'dead' || e.clip === 'spawn' }
  get heroFree() { const m = this.rig.mv; return !m || m.home }

  push(fx) {
    if (fx.miss) this.pop('miss', 'MISS', this.foeAt())
    else if (fx.dmg > 0) this.queue.push({ type: 'atk', dmg: fx.dmg, crit: fx.crit, skill: fx.skill, kill: fx.kill })
    if (fx.dead) this.queue.push({ type: 'fall', dmg: fx.hurt })
    else if (fx.hurt > 0) this.queue.push({ type: fx.block ? 'guard' : 'hurt', dmg: fx.hurt })
    if (this.queue.length > 4) { // the fight ran ahead of the animation (slow phone, tab in background): keep the newest
      const kept = this.queue.slice(-2)
      this.queue = kept
    }
  }

  foeAt() { return this.rig.screen(this.rig.e.x, -430) }
  heroAt() { return this.rig.screen(this.rig.x, -560) }

  /** Called by the rig on each hit that lands on screen. */
  onHit({ kind, at }) {
    const c = this.now
    if (kind !== 'dmg') { if (c) this.pop(kind === 'block' ? 'block' : 'hurt', `-${c.dmg.toLocaleString()}`, at); return }
    if (!c) return
    c.left--
    const part = c.left > 0 ? Math.floor(c.dmg / c.hits) : c.dmg - Math.floor(c.dmg / c.hits) * (c.hits - 1)
    this.pop(c.crit ? 'crit' : 'dmg', part.toLocaleString(), at)
    if (c.kill && c.left <= 0) {
      Object.assign(this.rig.e, { air: 0, down: 0, spike: 0, y: 0, vy: 0 })
      this.rig.enemyPlay('dead')
      this.dying = true
    }
  }

  /** Once per 60fps frame, before rig.tick(). */
  step(battle) {
    const { rig } = this, e = rig.e, mob = battle.currentMob
    // the old enemy has fallen (or the store moved on without us): bring in the current one
    if (mob?.image && !this.loading) {
      const gone = this.dying && (e.clip !== 'dead' || e.t > (this.queue.length ? 44 : 78))
      // the store already fights somebody else and no killing blow is left to show: let the hero finish, then swap
      const killing = this.queue.some((q) => q.kill) || (this.now?.kill && this.now.left > 0)
      const stale = !this.dying && !killing && this.shown !== mob.image
      if (stale && this.shown && !this.heroFree) return
      if (gone || stale || !this.shown) {
        this.dying = false; this.loading = true
        const src = mob.image
        rig.setEnemy({ src, name: mob.name, boss: battle.isBoss })
          .then(() => { this.shown = src }, () => { this.shown = src; this.onError?.(new Error(`enemy image failed: ${src}`)) })
          .finally(() => { this.loading = false })
      }
    }
    const next = this.queue[0]
    if (!next || this.loading || this.dying || rig.next || rig.stop) return
    if (next.type === 'atk') {
      if (this.foeBusy || e.down) return
      const mv = rig.mv, hits = mv?.hit || []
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
      this.queue.shift(); this.now = next; rig.play('fall'); return
    }
    // enemy strikes back: a full exchange when there is room, only the number when the fight is already behind
    if (this.queue.length > 1 || this.foeBusy) { this.queue.shift(); this.pop(next.type === 'guard' ? 'block' : 'hurt', `-${next.dmg.toLocaleString()}`, this.heroAt()); return }
    if (!this.heroFree || e.air || e.down) return
    this.queue.shift(); this.now = next; rig.play(next.type)
  }
}

export default function ArcadeArena({ player, fallback }) {
  const stage = useRef(null), layer = useRef(null), combo = useRef(null), live = useRef(null)
  const [state, setState] = useState('loading') // loading | ready | failed
  const gear = toRigGear(player)
  const key = gear ? JSON.stringify(gear) : ''
  const weapon = player.equipment?.weapon
  const usable = !!gear && state !== 'failed'

  // Gear: only the changed slots are swapped, so equipping mid-fight never restarts the scene.
  const wear = useRef(null)
  useEffect(() => {
    wear.current = () => {
      const rig = live.current?.rig
      if (!rig || !gear) return null
      rig.setGrade(...weaponGrade(weapon))
      return Promise.all(Object.entries(gear).filter(([slot, id]) => rig.equip[slot] !== id).map(([slot, id]) => rig.setGear(slot, id)))
    }
  })

  useEffect(() => {
    if (!usable) return undefined
    let dead = false, raf = 0, unsub = null, ro = null, rig = null
    const box = stage.current
    // The canvas is made here, not in JSX: a disposed WebGL context can never be used again on the same canvas.
    const canvas = document.createElement('canvas')
    canvas.className = 'arcade-canvas'
    box.prepend(canvas)
    const fail = (err) => { if (!dead) { console.error('[ArcadeArena]', err); setState('failed') } }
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

    const shape = () => {
      // the frame follows the box: wide screens see more of the stage, narrow ones move closer to the fighters
      const asp = Math.max(0.8, Math.min(2.2, box.clientWidth / Math.max(1, box.clientHeight)))
      rig.frame(Math.max(useGameStore.getState().battle.isBoss ? 1740 : 1600, 1057 * asp), asp)
      rig.resize()
    }

    import('../arcade-rig/index.js').then(async ({ Rig }) => {
      if (dead) return
      const hooks = {}
      rig = new Rig(canvas, hooks)
      const director = new Director(rig, pop)
      director.onError = (e) => console.warn('[ArcadeArena]', e.message)
      hooks.hit = (h) => director.onHit(h)
      hooks.combo = (n) => {
        const c = combo.current
        if (!c) return
        c.classList.toggle('on', n > 1)
        if (n > 1) c.firstChild.textContent = n
      }
      if (reduced()) rig.opt.flash = false
      live.current = { rig, director }
      shape()
      ro = new ResizeObserver(shape); ro.observe(box)
      await Promise.all([rig.setBg('/assets/arctron/arctron_panel_bg.png'), wear.current()])
      if (dead) return
      rig.flashT = {}
      unsub = useGameStore.subscribe((s, p) => {
        if (s.battle.fx && s.battle.fx !== p.battle.fx) director.push(s.battle.fx)
        if (s.battle.isBoss !== p.battle.isBoss) shape()
      })
      setState('ready')
      let last = performance.now(), acc = 0
      const loop = (t) => {
        if (dead) return
        raf = requestAnimationFrame(loop)
        acc = Math.min(acc + t - last, 80); last = t
        let did = false
        while (acc >= FRAME) { acc -= FRAME; did = true; director.step(useGameStore.getState().battle); rig.tick() }
        if (did) rig.render()
      }
      raf = requestAnimationFrame(loop)
    }).catch(fail)

    return () => {
      dead = true
      cancelAnimationFrame(raf); unsub?.(); ro?.disconnect()
      live.current = null
      rig?.dispose()
      canvas.remove()
    }
  }, [usable])

  useEffect(() => { if (state === 'ready') wear.current()?.catch((e) => console.error('[ArcadeArena]', e)) }, [key, weapon?.id, weapon?.uid, state])

  if (!usable) return fallback
  return (
    <div className="arcade-arena" ref={stage} data-state={state} role="img" aria-label="Battle">
      <div className="arcade-layer" ref={layer} aria-hidden="true" />
      <div className="arcade-combo" ref={combo} aria-hidden="true"><b />HIT</div>
    </div>
  )
}
