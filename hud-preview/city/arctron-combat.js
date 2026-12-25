/* Demo tarung Arctron: Stage 1 wae, tanpa bengkel. Ora ana login, ora ana /api, ora nyenggol simpenan game asli.
   Mesine maca saklar saka alamat nalika dimuat, dadi saklar dipasang dhisik lan alamate dibalekake sawise siap.
   ?class=warrior|ranger|technician saka War Gate ing kutha (wajib); tanpa class bali menyang kutha. ?direct=1 = layar judhul, tanpa kutha.
   ?safe=1 = tampilan Stage 1 sing lawas (cadangan). */
const $ = (id) => document.getElementById(id), home = location.href, q = new URLSearchParams(location.search)
if (!q.has('safe')) for (const [k, v] of [['wide', '1'], ['v2', '1']]) if (!q.has(k)) q.set(k, v)
history.replaceState(null, '', location.pathname + '?' + q)

const CLS = ['warrior', 'ranger', 'technician'], cls = CLS.includes(q.get('class')) ? q.get('class') : '', toCity = () => location.replace('./arctron-city.html')
if (cls) document.body.classList.add('deploy'); else if (!q.has('direct') && !q.has('safe')) { toCity(); await new Promise(() => {}) }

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
  await import('../../src/arcade-rig/stage-ui.js')
  await import('./combat-mecha.js')

  const game = window.STAGE = window.ArcadeStage.mount($('game')), { st } = game
  game.pause(false)
  await game.wear('warrior', { weapon: 'axe42' }, 'SSS') // klambi gawan saben jagoan
  if (q.get('fx3d') !== '0' && !q.has('safe')) try { window.FX3D = (await import('./combat-vfx3d.js')).vfx3d(st) } catch (e) { console.warn('3D effects off', e) }
  const begin = (auto) => {
    document.body.classList.remove('title'); $('title').hidden = true
    if (matchMedia('(hover:none)').matches) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {})
    st.start(); st.pick(Math.max(0, st.party.findIndex((h) => h.cls === cls))); st.auto = auto; st.ui.sync(); st.hooks && game.bar(); window.ArcadeSfx?.waiting && window.ArcadeSfx.open()
    document.querySelector('.st .at')?.setAttribute('aria-pressed', auto); document.querySelector('.st')?.classList.toggle('auto', auto)
  }
  // Bali menyang kutha: saben wektu, lan sawise Boss kalah
  const city = () => { const b = document.createElement('button'); b.textContent = 'Back to city'; b.onclick = toCity; return b }, exit = city(); exit.className = 'pn exit'; exit.textContent = '‹ City'; document.querySelector('.st .left').append(exit)
  const done0 = st.ui.done; st.ui.done = () => { done0(); const b = city(); b.style.marginLeft = '8px'; document.querySelector('.st .done').append(b) }
  if (cls) begin(false)
  play.onclick = () => begin(false); watch.onclick = () => begin(true)
  play.textContent = 'Play'; play.disabled = watch.disabled = false; play.focus({ preventScroll: true })
} catch (e) {
  console.error(e); play.textContent = 'Could not load. Tap to retry'; play.disabled = false; document.body.classList.remove('deploy'); play.onclick = () => location.reload()
}
history.replaceState(null, '', home)
