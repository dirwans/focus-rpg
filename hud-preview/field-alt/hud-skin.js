/* Skill bar of the 3D field tester: icons and button frames painted in Google Flow (sheets in ui/source, cut by ui/cut.py). The old HUD (src/arcade-rig/stage-ui.js) is only dressed, not edited.
 * The Warrior shows his Berserker skills and passives; the other classes keep their own glyphs inside the new frame. */
const u_cleave = new URL('./ui/cleave.webp', import.meta.url).href
const u_reaver = new URL('./ui/reaver.webp', import.meta.url).href
const u_resolve = new URL('./ui/resolve.webp', import.meta.url).href
const u_breaker = new URL('./ui/breaker.webp', import.meta.url).href
const u_hunger = new URL('./ui/hunger.webp', import.meta.url).href
const u_body = new URL('./ui/body.webp', import.meta.url).href
const u_rhythm = new URL('./ui/rhythm.webp', import.meta.url).href
const u_heavy = new URL('./ui/heavy.webp', import.meta.url).href
const u_frame = new URL('./ui/frame.webp', import.meta.url).href
const u_frame_ult = new URL('./ui/frame-ult.webp', import.meta.url).href
const img = (src) => `<img class="bi" src="${src}" alt="" draggable="false">`
const ART = [u_cleave, u_reaver, u_resolve, u_breaker, u_heavy].map(img) // the fifth button is still the field's old heavy move
const PASSIVE = [['Battle Hunger', img(u_hunger)], ['Unyielding Body', img(u_body)], ['Executioner\'s Rhythm', img(u_rhythm)]]

const CSS = `
.st .slots .sk { border:0 !important; border-radius:9px; background:#0a0f15 !important; box-shadow:0 3px 6px rgba(0,0,0,.55); overflow:visible !important; }
.st .slots .sk b { position:absolute; inset:9%; display:grid; place-items:center; overflow:hidden; border-radius:3px; }
.st .slots .sk b img { width:100%; height:100%; display:block; pointer-events:none; }
.st .slots .sk b svg { width:80%; height:80%; }
.st .slots .sk::before { content:''; position:absolute; inset:-1px; z-index:1; background:url("${u_frame}") center / 100% 100% no-repeat; pointer-events:none; }
.st .slots .sk.gold::before { background-image:url("${u_frame_ult}"); }
.st .slots .sk::after { inset:9%; border-radius:3px; }
.st .slots .sk u { z-index:2; }
.st .slots .sk .key { z-index:2; right:3px; bottom:2px; font-weight:700; }
.st .slots .sk.use { box-shadow:0 0 12px 3px #a9e4ff; }
.st .slots .sk.gold.use { box-shadow:0 0 12px 3px #ffc453; }
.st.phone-land .slots .sk { width:52px; height:52px; }
.st .passives { position:absolute; bottom:calc(100% + 6px); left:50%; transform:translateX(-50%); display:flex; gap:7px; pointer-events:none; z-index:4; }
.st .passives i { position:relative; width:28px; height:28px; }
.st .passives img { width:100%; height:100%; display:block; border-radius:50%; border:1.5px solid #c3d2e2; box-sizing:border-box; box-shadow:0 2px 4px rgba(0,0,0,.6); }
.st .passives em { position:absolute; right:-2px; bottom:-2px; font:700 12px/1 system-ui; font-style:normal; color:#fff; text-shadow:0 0 3px #000,0 0 2px #000; }
`

export function hudSkin({ st, skills }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style)
  let row = null, count = null, was = ''
  return function dress() {
    const slots = document.querySelector('.st .slots')
    if (!slots) return
    const warrior = st.lead?.cls === 'warrior'
    slots.querySelectorAll('.sk').forEach((b, i) => {
      const ic = b.firstElementChild
      b.classList.toggle('gold', i === (warrior ? 3 : 4)) // gold = the ultimate
      if (warrior && ART[i] && !ic.querySelector('.bi')) ic.innerHTML = ART[i] // the old HUD draws its own glyph again after a weapon or hero switch
    })
    if (!row) {
      row = document.createElement('div'); row.className = 'passives'
      row.innerHTML = PASSIVE.map(([name, art]) => `<i title="${name}">${art}<em></em></i>`).join('')
      slots.append(row); count = row.querySelectorAll('em')[2]
    }
    row.style.display = warrior ? 'flex' : 'none'
    if (!warrior) return
    const n = String(skills.kits.get(st.lead)?.stacks || '')
    if (n !== was) count.textContent = was = n
  }
}
