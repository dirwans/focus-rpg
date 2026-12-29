import { LOADOUT, armFor, nameOf, turn } from '../../src/chars/loadout.js'
import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import './city.css'
import { useGameStore } from '../../src/store/gameStore'
import { useTimer } from '../../src/hooks/useTimer'
import { toRigGear } from '../../src/lib/arcadeGearMap'
import { getJobLane } from '../../src/components/PilotSprites'
import { handleBackButtonStack } from '../../src/lib/backButtonManager'
import ShopPanel, { SHOPS } from './ShopPanel'
import NpcLive from './NpcLive'
import { preloadField } from './combat-files'
import { optUrl } from '../../src/chars/mecha/opt-assets.js'
import '../../src/arcade-rig/city-kit.js'
import '../../src/arcade-rig/city-dock.js'
const SCREENS = { main: lazy(() => import('../../src/screens/Main')), unit: lazy(() => import('../../src/screens/Unit')), ranks: lazy(() => import('../../src/screens/Ranks')), cargo: lazy(() => import('../../src/screens/Cargo')), trade: lazy(() => import('../../src/screens/Trade')), battle: lazy(() => import('../../src/screens/Battle')), mine: lazy(() => import('../../src/screens/Mine')), premium: lazy(() => import('../../src/screens/PremiumShop')), ascension: lazy(() => import('../../src/screens/Ascension')), inventory: lazy(() => import('../../src/screens/Inventory')) }
const MODALS = { map: lazy(() => import('./DeployPanel')), credits: lazy(() => import('./CreditsPanel')), mail: lazy(() => import('../../src/components/MailboxModal')), event: lazy(() => import('../../src/components/EventModal')), library: lazy(() => import('../../src/components/LibraryModal')), settings: lazy(() => import('../../src/components/SettingsModal')), social: lazy(() => import('../../src/components/SocialModal')) }
const { City, MAP, ASP, ZOOM } = window.ArcadeCity, HUE = ['#ff6d1f', '#22d0ec', '#ff4030', '#ffc78a', '#d56cff', '#4dff8c'], ACT = { hall: 'Enter', stall: 'Talk', post: 'Open' }
const TITLE = { trade: 'MARKET', premium: 'PREMIUM SHOP', cargo: 'CARGO', main: 'BASE', unit: 'CHAR', inventory: 'GEARS', battle: 'BATTLE', mine: 'T-MINE', ranks: 'RANKS', ascension: 'ASCENSION', settings: 'SETTINGS', social: 'SOCIAL', map: 'DEPLOY' }

class Guard extends Component { state = { e: null }; static getDerivedStateFromError(e) { return { e } } render() { return this.state.e ? <p className="ct-err">This window failed: {String(this.state.e.message)}</p> : this.props.children } }

/** Armor of a player in rig ids. The city hero holds no weapon, and a gun (no rig moves yet) must not stop the armor from showing. */
const armorOf = (p) => toRigGear({ ...p, equipment: { ...p.equipment, weapon: null, shield: null } })
/** Set coba-coba neng kutha: mung tampilan, gear asline ora owah. null = gear sing dienggo. */
const SETS = [['My gear', null], ['Bare', 'none'], ['Set 1', 'lv1'], ['Set 32', 'lv32'], ['Set 42', 'lv42'], ['Set 55', 'lv55']]

const BODIES = [['warrior', 'Warrior'], ['ranger', 'Ranger'], ['technician', 'Technician']], bodyOf = (job) => ({ ranger: 1, specialist: 2 }[getJobLane(job)] || 0)

/** Ruangan lan awake saben NPC: rooms/<jeneng>.webp + rooms/<jeneng>-npc.webp. */
const ROOMS = { arsenal_keeper: 'weapon-master', armory_keeper: 'armor-master', potion_merchant: 'potion-merchant', mining_supplier: 'mining-supplier', forge_master: 'enchantment-master', master_artisan: 'craft-master', vault_keeper: 'warehouse-keeper', trade_broker: 'auction-manager', premium_shop_mgr: 'premium-shop', guild_steward: 'guild-manager', grand_warden: 'quest-manager', eminence_qm: 'eminence-qm' }
const roomArt = (k) => optUrl('/assets/arctron/mecha/rooms/' + k + '.webp')

/** Toko: ruangan, NPC sing urip lan omongane, menu neng tengen. */
function Shop({ w, room, city }) {
  const [line, setLine] = useState({ text: SHOPS[w.npc][0], n: 0 }), bg = useRef(null), say = useCallback((text, how) => setLine((l) => ({ text, how, n: l.n + 1 })), [])
  return <div className="ct-shop" onPointerMove={(e) => { const x = e.clientX / innerWidth - 0.5; bg.current.style.transform = `scale(1.04) translateX(${-x * 14}px)` }}><img ref={bg} className="ct-room" src={roomArt(room)} alt="" /><NpcLive npc={w.npc} city={city} src={roomArt(room + '-npc')} name={w.title} mood={line} /><p className={'ct-say ' + (line.how || '')} role="status">{line.text}</p><div className="ct-desk"><ShopPanel npc={w.npc} say={say} /></div></div>
}

/** Isi app neng njero bingkai. transform neng .ct-body nggawe position:fixed tetep neng njero bingkai. */
function Win({ w, city, close }) {
  const Screen = SCREENS[w.screen], Modal = MODALS[w.modal], room = ROOMS[w.npc]
  return <div className="ct-veil" onPointerDown={(e) => e.target === e.currentTarget && close()}>
    <section className={'ct-win' + (w.npc || Modal ? ' bare' : '') + (room ? ' room' : '')} role="dialog" aria-label={w.title} style={{ '--h': HUE[w.hue ?? 0] }}>
      <header><i className="ct-logo" /><b>{w.title}</b><span>{w.info}</span><button onClick={close}>Close<kbd>Esc</kbd></button></header>
      <div className="ct-body"><Guard key={JSON.stringify(w)}><Suspense fallback={<p className="ct-page">Loading…</p>}>{room ? <Shop w={w} room={room} city={city} /> : Modal ? <Modal onClose={close} /> : Screen ? <div className="ct-page"><Screen /></div> : null}</Suspense></Guard></div>
    </section></div>
}

function MiniMap({ city, go }) {
  const cv = useRef(null), me = useRef(null), W = 208, H = 80, sx = W / MAP.X1, sz = H / MAP.Z1
  useEffect(() => { const x = cv.current.getContext('2d'); x.scale(2, 2); x.fillStyle = '#4b4f5a'; for (const [cx, cz, w, d] of MAP.rects) x.fillRect((cx - w) * sx, H - (cz + d) * sz, w * 2 * sx, d * 2 * sz + 1); x.strokeStyle = HUE[1]; x.beginPath(); x.arc(MAP.CORE.x * sx, H - MAP.CORE.z * sz, 7, 0, 7); x.stroke(); for (const p of MAP.PLACES) { x.fillStyle = HUE[p.hue]; if (p.type === 'hall') x.fillRect((p.x - p.w) * sx, 0, p.w * 2 * sx, 4); else { x.beginPath(); x.arc(p.x * sx, H - (p.z - 200) * sz, 2.4, 0, 7); x.fill() } }
    let id; const f = () => { const c = city.current; if (c?.on && me.current) me.current.style.transform = `translate(${c.wx * sx}px,${H - c.z * sz}px)`; id = requestAnimationFrame(f) }; f(); return () => cancelAnimationFrame(id) }, [])
  return <div className="ct-mini" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); go((e.clientX - r.left) / r.width * MAP.X1, (1 - (e.clientY - r.top) / r.height) * MAP.Z1) }}><canvas ref={cv} width={W * 2} height={H * 2} /><i ref={me} /></div>
}

export default function CityApp() {
  useTimer()
  const box = useRef(null), cv = useRef(null), city = useRef(null), joy = useRef(null), fpsEl = useRef(null), nearRef = useRef(null), winRef = useRef(null)
  const [near, setNear] = useState(null), [win, setWin] = useState(null), [load, setLoad] = useState('Loading city…'), [list, setList] = useState(false), [snd, setSnd] = useState(!window.ArcadeSfx.off), [menu, setMenu] = useState(false), [mag, setMag] = useState(() => Math.min(ZOOM.max, Math.max(ZOOM.min, +localStorage.getItem('kutha-zoom4') || ZOOM.start)))
  const player = useGameStore((s) => s.player), screen = useGameStore((s) => s.screen), timer = useGameStore((s) => s.timer)
  winRef.current = win
  const [mine, setMine] = useState(null) // Character or Gears of the real account, in a frame (town-menu.html)
  const open = useCallback((p) => { if (['unit', 'inventory'].includes(p.open.screen)) { city.current?.halt(); setList(false); setMenu(false); return setMine(p.open.screen) } city.current?.halt(); setList(false); setMenu(false); setWin({ ...p.open, title: p.tag || p.title, info: p.info, hue: p.hue }) }, [])
  const close = useCallback(() => { setWin(null); useGameStore.getState().setScreen('hq') }, [])

  // Isi app sing ngganti layar (contone NPC ngirim menyang Market) mbukak jendhela uga.
  useEffect(() => { if (screen === 'hq' || !SCREENS[screen]) { if (screen === 'hq' && winRef.current?.screen) setWin(null); return } if (winRef.current?.screen !== screen) setWin({ screen, title: TITLE[screen] || screen, info: '', hue: 0 }) }, [screen])
  useEffect(() => { if (win?.screen && useGameStore.getState().screen !== win.screen) useGameStore.getState().setScreen(win.screen) }, [win])

  useEffect(() => {
    let raf = 0, last = 0, acc = 0, slow = 0, n = 0, t0 = 0, calm = Infinity, dead = false; const st = new City(cv.current, { near: (p) => { nearRef.current = p; setNear(p); if (p?.open.npc) { const ready = () => { if (dead || nearRef.current !== p) return; if (st.speed > 0.3) return setTimeout(ready, 300); st.host?.(p.open.npc).catch(() => {}) }; setTimeout(ready, 300) } }, arrive: open, wear: (c) => { const p = useGameStore.getState().player, g = armorOf(p); c.body = BODIES[bodyOf(p.job)][0]; if (g) return c.dress(c.party[0], g) }, ready: () => { setLoad(''); window.__perfPlayable?.() }, full: () => { calm = performance.now() } }); city.current = st; window.__city = st; window.ArcadeSfx?.attach(st)
    const size = () => { const vw = box.current.clientWidth, vh = box.current.clientHeight, w = Math.max(vw, vh * ASP); Object.assign(cv.current.style, { width: w + 'px', height: w / ASP + 'px', left: (vw - w) / 2 + 'px', top: (vh - w / ASP) * 0.5 + 'px' }); st.W = 0; st.resize() }
    const loop = (t) => { if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(100, t - last); last = t; if (winRef.current || document.hidden) { acc = 0; t0 = 0; return } acc += dt; let k = 0; while (acc >= 15.5 && k++ < 4) { st.tick(); acc = Math.max(0, acc - 16.667) } if (k > 4) acc = 0; st.render()
      n++; if (!t0) { t0 = t; n = 0 } else if (t - t0 > 1000) { const f = n * 1000 / (t - t0); st.fps = f; if (fpsEl.current) fpsEl.current.textContent = Math.round(f) + ' fps'; n = 0; t0 = t; if (performance.now() - calm > 4000 && f > 8 && f < 48) { const min = Math.max(0.76, 1 / Math.min(2, devicePixelRatio || 1)); if (++slow > 2 && (st.q || 1) > min) { st.q = Math.max(min, (st.q || 1) * 0.87); slow = 0; size() } } else slow = 0 } } // HP lawas: gambare dicilikake sithik (ora tau ngisor piksel layar, ben ora burem). Ngisor 8 fps = tab lagi disirep browser, dudu HP lemot
    size(); addEventListener('resize', size); st.load().catch((e) => { console.error(e); setLoad('The city failed to load: ' + e.message) }); raf = requestAnimationFrame(loop)
    const K = { Shift: 'run', ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' }, typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
    const key = (e) => { const v = e.type === 'keydown'; if (v && e.key === 'Escape') { if (winRef.current) { if (!handleBackButtonStack()) close() } setList(false); setMenu(false); return } if (typing(e) || winRef.current) return; const k = K[e.key] || K[e.key.toLowerCase?.()]; if (k) { st.key[k] = v; e.preventDefault() } else if (v && !e.ctrlKey && (e.key === '+' || e.key === '=' || e.key === '-')) zoom(e.key === '-' ? 1 / 1.15 : 1.15); else if (v && !e.repeat && (e.key === 'e' || e.key === 'E' || (e.key === 'Enter' && e.target === document.body)) && nearRef.current) open(nearRef.current) }
    const blur = () => st.halt(); addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('blur', blur)
    return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('blur', blur) }
  }, [])
  useEffect(() => { if (!load) { const id = setTimeout(preloadField, 800); return () => clearTimeout(id) } }, [load]) // field diunduh saiki, dadi Deploy cepet
  // zoom: rodha mouse, jiwit rong driji, tombol + -
  const zoom = useCallback((f) => { const st = city.current; if (!st) return; const m = st.zoomTo(st.mag * f); setMag(m); localStorage.setItem('kutha-zoom4', m) }, [])
  const fingers = useRef(new Map()), wide = () => { const [a, b] = [...fingers.current.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }
  useEffect(() => { const el = box.current, f = (e) => { if (e.target.closest('.ct-list,.ct-win')) return; e.preventDefault(); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 33 : e.deltaY)) * 0.0014)) }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f) }, [])
  useEffect(() => { const st = city.current; if (!st) return; st.zoomTo(mag); if (st.sc && !st.T) { st.sc.z = st.zoom * mag; st.look('wide', true) } }, [])
  // Gear sing diganti neng GEARS langsung katon neng awake.
  const gear = JSON.stringify(armorOf(player))
  useEffect(() => { const st = city.current, g = JSON.parse(gear); if (st?.ready && g) { st.dress(st.party[0], g); setKit(0) } }, [gear])
  useEffect(() => { const done = (m) => { if (m.origin === location.origin && m.data === 'town-menu:close') { setMine(null); window.myPilot?.() } }; addEventListener('message', done); return () => removeEventListener('message', done) }, [])
  useEffect(() => { const i = bodyOf(player.job); setBody(i); city.current?.setBody?.(BODIES[i][0]) }, [player.job])
  const [body, setBody] = useState(() => bodyOf(player.job)), swap = (d) => { const st = city.current; if (!st?.ready || load) return; const i = (body + d + BODIES.length) % BODIES.length; setBody(i); st.setBody(BODIES[i][0]) }
  const [kit, setKit] = useState(0), wear = (d) => { const st = city.current; if (!st?.ready || load) return; const i = (kit + d + SETS.length) % SETS.length, id = SETS[i][1], own = armorOf(player), g = id ? { ...own, helmet: id, armor: id, pants: id, gloves: id, boots: id } : own; if (!g) return; setKit(i); st.dress(st.party[0], g) }
  // Weapon in hand: follows the set on screen (a new pilot starts with set 1), the arrows pick another one live.
  const armCls = BODIES[body][0], armTier = SETS[kit][1]?.replace(/\D/g, '') || '1', armKey = armCls + armTier
  const [pick, setPick] = useState(null), arm = pick?.key === armKey ? pick : { key: armKey, ...armFor(armCls, armTier) }
  useEffect(() => { city.current?.setArm?.([arm.weapon, arm.shield]) }, [arm.weapon, arm.shield, armCls])

  const tap = (e) => { const st = city.current; if (!st?.on || load) return; const F = fingers.current; if (e.pointerType === 'touch') { if (e.type === 'pointerdown') F.set(e.pointerId, [e.clientX, e.clientY]); else if (F.has(e.pointerId)) { const w0 = F.size === 2 ? wide() : 0; F.set(e.pointerId, [e.clientX, e.clientY]); if (w0 > 20) zoom(wide() / w0) } if (F.size > 1) { if (st.drag) st.walkTo(st.wx, st.z); st.drag = 0; return } } const r = cv.current.getBoundingClientRect(), q = st.pick2((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); if (e.type === 'pointerdown') { cv.current.setPointerCapture?.(e.pointerId); st.drag = 0; if (q.place) return st.visit(q.place); st.drag = 1; st.walkTo(q.x, q.z) } else if (st.drag && e.buttons && performance.now() - (st.dragT || 0) > 180) { st.dragT = performance.now(); st.walkTo(q.x, q.z) } }
  const lift = (e) => { fingers.current.delete(e.pointerId); if (city.current) city.current.drag = 0 }
  const stick = (e) => { const el = joy.current, st = city.current; if (!st) return; if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId); else if (e.type === 'pointermove' && !el.hasPointerCapture(e.pointerId)) return; const end = e.type === 'pointerup' || e.type === 'pointercancel', r = el.getBoundingClientRect(), R = r.width / 2; let x = end ? 0 : (e.clientX - r.left - R) / R, y = end ? 0 : (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } st.stick = l < 0.15 ? [0, 0] : [x, -y]; el.firstChild.style.transform = `translate(${x * R * 0.62}px,${y * R * 0.62}px)` }
  const focus = timer?.state === 'running', travel = (p) => { setList(false); document.activeElement?.blur(); city.current?.visit(p) }

  return <div className="ct" ref={box}>
    <canvas ref={cv} onPointerDown={tap} onPointerMove={tap} onPointerUp={lift} onPointerCancel={lift} onContextMenu={(e) => e.preventDefault()} />
    <div className="ct-id"><i className="ct-logo" /><div><b>{player.name}</b><span>Lv.{player.level}<em>{(player.resources?.crd ?? 0).toLocaleString('en-US')} CRD</em>{focus && <em>FOCUS</em>}</span></div></div>
    <div className="ct-right"><MiniMap city={city} go={(x, z) => city.current?.walkTo(x, z)} />
      <div className="ct-bar"><button aria-expanded={list} onClick={() => { setList(!list); setMenu(false) }}>City map</button><button aria-expanded={menu} onClick={() => { setMenu(!menu); setList(false) }}>Menu</button></div>
      <div className="ct-zoom"><button aria-label="Zoom out" disabled={mag <= ZOOM.min * 1.001} onClick={() => zoom(1 / 1.2)}>−</button><span>Zoom {Math.round(mag / ZOOM.start * 100)}%</span><button aria-label="Zoom in" disabled={mag >= ZOOM.max * 0.999} onClick={() => zoom(1.2)}>+</button></div>
      <div className="ct-zoom"><button aria-label="Previous set" onClick={() => wear(-1)}>‹</button><span>{SETS[kit][0]}</span><button aria-label="Next set" onClick={() => wear(1)}>›</button></div>
      <div className="ct-zoom"><button aria-label="Previous body" onClick={() => swap(-1)}>‹</button><span>{BODIES[body][1]}</span><button aria-label="Next body" onClick={() => swap(1)}>›</button></div>
      <div className="ct-zoom"><button aria-label="Previous weapon" onClick={() => setPick({ ...arm, weapon: turn(LOADOUT[armCls].weapon, arm.weapon, -1) })}>‹</button><span>{arm.weapon ? nameOf(arm.weapon) : 'No weapon'}</span><button aria-label="Next weapon" onClick={() => setPick({ ...arm, weapon: turn(LOADOUT[armCls].weapon, arm.weapon, 1) })}>›</button></div>
      {menu && <div className="ct-pop">{[['unit', 'Character'], ['inventory', 'Gears']].map(([tab, label]) => <button key={tab} onClick={() => { setMenu(false); setMine(tab) }}>{label}</button>)}<button onClick={() => window.location.assign('/?logout=1')}>Log out</button><button onClick={() => open({ open: { modal: 'social' }, tag: 'SOCIAL', hue: 1 })}>Social</button><button onClick={() => open({ open: { modal: 'settings' }, tag: 'SETTINGS', hue: 3 })}>Settings</button><button onClick={() => open({ open: { modal: 'credits' }, tag: 'CREDITS', hue: 0 })}>Credits</button><button onClick={() => { window.ArcadeSfx.mute(snd); setSnd(!snd) }}>Sound: {snd ? 'ON' : 'OFF'}</button><p ref={fpsEl} /></div>}
      {list && <div className="ct-list">{[['hall', 'Halls'], ['stall', 'NPCs'], ['post', 'Boards']].map(([k, t]) => <div key={k}><h3>{t}</h3>{MAP.PLACES.filter((p) => p.type === k).map((p) => <button key={p.id} style={{ '--h': HUE[p.hue] }} onClick={() => travel(p)}><b>{p.type === 'stall' ? p.name : p.tag}</b><span>{p.info}</span></button>)}</div>)}</div>}</div>
    <div className="ct-joy" ref={joy} aria-label="Joystick" onPointerDown={stick} onPointerMove={stick} onPointerUp={stick} onPointerCancel={stick}><i /></div>
    {!load && !win && !menu && !list && <button className="ct-deploy" onClick={() => open(MAP.PLACES.find((p) => p.id === 'gate'))}>DEPLOY</button>}
    {near && !win && !menu && <button className="ct-act" style={{ '--h': HUE[near.hue] }} onClick={() => open(near)}><span>{ACT[near.type]}<kbd>E</kbd></span><b>{near.type === 'stall' ? near.name : near.tag}</b><small>{near.info}</small></button>}
    {load && <div className="ct-load"><i className="ct-logo" /><p>{load}</p></div>}
    {win && <Win w={win} city={city.current} close={close} />}
    {mine && <iframe title="Character and gears" src={'/town-menu.html?tab=' + mine} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0, zIndex: 50, background: '#0a0d11' }} />}
    <div className="ct-turn"><i className="ct-logo" /><p>Rotate your phone to landscape</p><p className="ct-tapfull">or tap here</p></div>
  </div>
}
