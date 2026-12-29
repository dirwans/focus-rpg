/* Demo tarung Arctron: Stage 1 wae, tanpa bengkel. Ora ana login, ora ana /api, ora nyenggol simpenan game asli.
   Mesine maca saklar saka alamat nalika dimuat, dadi saklar dipasang dhisik lan alamate dibalekake sawise siap.
   ?class=warrior|ranger|technician saka War Gate ing kutha (wajib); tanpa class bali menyang kutha. ?direct=1 = layar judhul, tanpa kutha.
   ?safe=1 = tampilan Stage 1 sing lawas (cadangan). */
import './full.js'
import { filesReady, getFiles } from './combat-files.js'
import { coop, prepareCoop, steadyMath } from './coop.js'
const $ = (id) => document.getElementById(id), home = location.href, q = new URLSearchParams(location.search)
if (!q.has('safe')) for (const [k, v] of [['wide', '1'], ['v2', '1']]) if (!q.has(k)) q.set(k, v)
history.replaceState(null, '', location.pathname + '?' + q)

const CLS = ['warrior', 'ranger', 'technician'], cls = CLS.includes(q.get('class')) ? q.get('class') : '', toCity = () => location.replace(q.get('from') === 'sanctuary' ? './hud-preview/sanctuary/sanctuary-3d.html' : './hud-preview/city-3d/arctron-city-3d.html' + (cls ? '?class=' + cls : ''))
const team = q.has('coop') // ?coop=1 / ?coop=CODE: demo telung pemain (coop.js)
if (team) steadyMath()
if (cls || team) document.body.classList.add('deploy'); else if (!team && !q.has('direct') && !q.has('safe')) { toCity(); await new Promise(() => {}) }
if (__PERF_TEST__) (await import('./perf-timing.js')).perfStart('combat')
await filesReady
const FILES = await getFiles()

// Persentase = pira berkas field sing wis teka
const bar = $('bar'), names = new Set(FILES.map((f) => new URL(f, location.href).pathname)), got = new Set()
let ready3d = false
const SOLO = { warrior: [2.2, 2.2], ranger: [3.4, 3.2], technician: [2.8, 3] } // [HP, serangan] ping pira
const count = (l) => { for (const e of l) { const p = new URL(e.name).pathname; if (names.has(p)) got.add(p) } const v = Math.min(99, Math.round(got.size / names.size * 100)); if (ready3d) return; bar.style.setProperty('--p', Math.max(3, v)); bar.lastElementChild.textContent = `Loading the field… ${v}%` }
try { new PerformanceObserver((l) => count(l.getEntries())).observe({ type: 'resource', buffered: true }) } catch { /* tanpa persentase */ }

const play = $('play'), watch = $('watch')
try {
  // Urutane penting: saben berkas nempel neng window lan butuh sing sadurunge
  await import('../../src/arcade-rig/plates.js')
  await import('../../src/arcade-rig/gear.js')
  await import('../../src/arcade-rig/moves.js')
  await import('../../src/arcade-rig/enemies.js')
  await import('../../src/arcade-rig/facing.js')
  await import('../../src/arcade-rig/engine.js')
  await import('../../src/arcade-rig/puffling.js')
  await import('../../src/arcade-rig/hopper.js')
  await import('../../src/arcade-rig/boar.js')
  await import('../../src/arcade-rig/behemoth.js')
  await import('../../src/arcade-rig/sfx.js')
  await import('../../src/arcade-rig/stage.js')
  if (team) prepareCoop()
  await import('../../src/arcade-rig/stage-ui.js')
  await import('./combat-mecha.js')
  await import('./combat-enemies3d.js')

  const game = window.STAGE = window.ArcadeStage.mount($('game')), { st } = game
  // Solo: mung class sing dipilih. Musuhe cacahe padha, dadi HP lan serangane ditambah
  const solo = !team && !!cls && q.get('mode') === 'solo'
  if (solo) {
    const h = st.party.find((x) => x.cls === cls), rows = document.querySelectorAll('.st .who'), tags = document.querySelectorAll('.st .tag')
    st.party.forEach((x, i) => { if (x !== h) { rows[i].style.display = 'none'; tags[i].style.display = 'none' } })
    h.d = { ...h.d, hp: Math.round(h.d.hp * SOLO[cls][0]), at: [0, h.d.at[1]] }; st.party = [h]; st.lead = st.me = h; st.take(h)
    st.hooks = { hit: (o) => o.kind === 'dmg' && st.wound({ ...o, base: o.base * SOLO[cls][1] }) }
    // AUTO dewekan nganggo bedhil: yen dikrubut ojo mundur terus, mandheg lan nembak
    const force0 = st.force; let shaken = -999; st.force = function (k, ...a) { if (/^s(Hit|Hurt)/.test(k)) { if (this.T >= shaken && this.T - shaken < 100) return; shaken = this.T } return force0.call(this, k, ...a) } // ora kejebak kena pukul terus-terusan
    const brain0 = st.brain; let back = 0
    st.brain = function () {
      const v = brain0.call(this), t = [...this.live].sort((a, b) => Math.abs(a.e.x - this.x) - Math.abs(b.e.x - this.x))[0]; if (this.mv?.fire) back = 0
      if (this.kind !== 'gun' || this.mv || this.ask || this.dead || this.over || !t || t.dead || t.d.boss || !(v[0] || v[1]) || Math.abs(t.e.x - this.x) > 1100 || ++back < 10) return v
      back = 0; if (t.e.x < this.x) this.face(-this.dir); this.combine(1, Math.abs(t.e.x - this.x)); return [0, 0]
    }
    document.querySelector('.st [aria-label="Switch hero"]').style.display = 'none'
    const ask0 = st.ui.ask; st.ui.ask = (f, strong, policy) => { if (f) { strong = h.hp > h.max * 0.6 && st.pots > 0; f.tip = strong } ask0(f, strong, policy) }
  }
  const net = team && coop({ game, st, title: $('title'), seat: CLS.indexOf(cls), toCity, start: () => { document.body.classList.remove('title'); $('title').hidden = true; game.bar() } })
  game.pause(false)
  await game.wear('warrior', { weapon: 'axe42' }, 'SSS') // klambi gawan saben jagoan
  if (q.get('fx3d') !== '0' && !q.has('safe')) try { window.FX3D = (await import('./combat-vfx3d.js')).vfx3d(st) } catch (e) { console.warn('3D effects off', e) }
  // Hero 2D lawas ora oleh ketok: enteni nganti kabeh hero 3D siap (paling suwe 60 detik)
  ready3d = true; bar.lastElementChild.textContent = 'Preparing your mecha…'; bar.style.setProperty('--p', 99)
  let k3 = 0 // gambar pisanan sing njaluk hero 3D digawe; sabanjure mung ngenteni
  const need = st.party.map((h) => h.i + ':' + h.cls), t0 = performance.now(), nap = (ms) => new Promise((r) => setTimeout(r, ms))
  while (window.COMBAT3D && !need.every((k) => window.COMBAT3D.actors.has(k)) && performance.now() - t0 < 60000) { if (!(k3++ % 25)) st.render(); await nap(60) }
  for (let i = 0; i < 4; i++) { st.render(); await nap(40) } // tekstur munggah menyang GPU
  const begin = (auto) => {
    document.body.classList.remove('title'); $('title').hidden = true
    st.start(); st.pick(Math.max(0, st.party.findIndex((h) => h.cls === cls))); st.auto = auto; st.ui.sync(); st.hooks && game.bar(); window.ArcadeSfx?.waiting && window.ArcadeSfx.open()
    document.querySelector('.st .at')?.setAttribute('aria-pressed', auto); document.querySelector('.st')?.classList.toggle('auto', auto)
  }
  // Bali menyang kutha: saben wektu, lan sawise Boss kalah
  const city = () => { const b = document.createElement('button'); b.textContent = 'Back to city'; b.onclick = toCity; return b }, exit = city(); exit.className = 'pn exit'; exit.textContent = '‹ City'; document.querySelector('.st .left').append(exit)
  const pmExtra = document.querySelector('.st .pmenu [data-n="extra"]'), pmCity = pmExtra && city(); if (pmCity) { pmCity.className = 'pn pm-city'; pmCity.textContent = 'City'; pmExtra.append(pmCity) }
  const done0 = st.ui.done; st.ui.done = () => { done0(); const b = city(); b.style.marginLeft = '8px'; document.querySelector('.st .done').append(b) }
  if (net) net.loaded(); else if (cls) begin(false)
  play.onclick = () => begin(false); watch.onclick = () => begin(true)
  play.textContent = 'Play'; play.disabled = watch.disabled = false; window.__perfPlayable?.(); play.focus({ preventScroll: true })
} catch (e) {
  console.error(e); play.textContent = 'Could not load. Tap to retry'; play.disabled = false; document.body.classList.remove('deploy'); play.onclick = () => location.reload()
}
history.replaceState(null, '', home)
