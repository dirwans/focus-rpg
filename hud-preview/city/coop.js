/* CO-OP DEMO — up to three players in one field, live.
 * Every phone runs the whole fight itself. The server (coop-server.js) only sends all of them the same numbered list of
 * inputs, 20 times a second, and one shared seed. Same seed + same inputs + same code = the same fight, so nobody is the host.
 * Rules that keep it equal:
 *  - inside a fight step Math.random is the shared one; effects, sound and labels use the browser's own (loose);
 *  - nothing outside a step may change the fight: buttons only send, and the fight's own numbers are put back before each step;
 *  - which hero is "led" differs per phone, so inside a step it is decided per hero.
 * A fingerprint is sent once a second; the server says so when two phones differ. */
const STEP = 3, LEAD = 4 // fight steps per server turn; steps kept in hand against an uneven connection
const SEAT = ['Warrior', 'Ranger', 'Technician']

/** Processors may differ in the last digit of sin, exp and so on. Rounded to 32 bits they agree. Call before the engine loads. */
export function steadyMath() {
  if (Math.steady) return; Math.steady = true
  for (const k of ['sin', 'cos', 'tan', 'atan2', 'exp', 'pow', 'hypot', 'log', 'asin', 'acos', 'atan', 'tanh']) { const f = Math[k]; Math[k] = (...a) => Math.fround(f(...a)) }
}

/** The sound layer takes hold of Stage.tick when the field is mounted, so the shared step must be in place before that. */
let step = null
export function prepareCoop() { const proto = window.ArcadeStage.Stage.prototype, tick0 = proto.tick; proto.tick = function () { return step ? step(this, tick0) : tick0.call(this) } }

export function coop({ game, st, title, seat = -1, toCity, start }) {
  const proto = window.ArcadeStage.Stage.prototype, real = Math.random, P = {}, ui = st.ui, chain = st.tick, hooks0 = st.hooks
  for (const k of ['heroTick', 'flow', 'camera', 'press', 'potion', 'answer', 'start', 'leaf', 'leafTick', 'spark', 'dust', 'thud', 'shoot', 'jolt', 'wound']) P[k] = proto[k]
  let rng = 1, inside = false, on = false, mine = 0, held = [], round = 0, steps = 0, avail = 0, frames = new Map(), wait = true, uiQ = [], sent = '', cmds = [], fireAt = 0, quietRun = false, over = false, lost = false
  const seats = [0, 1, 2].map(() => ({ human: false, auto: false, x: 0, z: 0 })), canon = st.party[0]

  /* ---------- the shared random numbers ---------- */
  const dice = () => { rng = rng + 0x6D2B79F5 | 0; let t = Math.imul(rng ^ rng >>> 15, 1 | rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const under = (r, fn) => { const was = Math.random; Math.random = r; try { return fn() } finally { Math.random = was } }
  const loose = (fn) => under(real, fn)
  const sim = (fn) => { const was = inside; inside = true; try { return under(dice, fn) } finally { inside = was } }

  /* ---------- the fight's own numbers, put back before every step ---------- */
  const save = () => { st.take(canon); held = st.foes.map((f) => [f, f.e.x, f.e.vx, f.face]) }
  const back = () => { st.me = canon; for (const [f, x, vx, face] of held) { f.e.x = x; f.e.vx = vx; f.face = face } }
  const front = () => { // whoever is furthest ahead opens the next group; the AUTO heroes follow that player
    const at = (h) => h.ox + h.dir * h.x, L = st.party.filter((h) => seats[h.i].human), up = L.filter((h) => !h.dead), pool = up.length ? up : L.length ? L : st.party
    const best = pool.reduce((a, b) => at(b) > at(a) ? b : a), now = pool.includes(st.boss1) ? st.boss1 : best
    return st.boss1 = at(best) > at(now) + 400 ? best : now
  }
  const asLead = (h, fn) => { const n = seats[h.i], L = st.lead; st.lead = h; st.auto = n.auto; try { return fn() } finally { n.auto = st.auto; st.lead = L; st.auto = false } }

  function apply(e) {
    for (const [i, a, z, list] of e) {
      const n = seats[i], h = st.party[i]; if (!n) continue
      if (a === 'on' || a === 'off') { Object.assign(n, { human: a === 'on', auto: false, x: 0, z: 0 }); h.queue = []; continue }
      n.x = a / 100; n.z = z / 100
      for (const c of list) {
        if (c === 'auto') { n.auto = !n.auto; h.queue = [] } else if (c === 'fight' || c === 'skip') { st.auto = false; P.answer.call(st, c, false); if (c === 'fight') st.say('CULPRIT!', 'Everyone fights') }
        else asLead(h, () => c === 'potion' ? P.potion.call(st) : P.press.call(st, c))
      }
    }
  }
  /** One step of the fight, 1/60 second. */
  step = (s, tick0) => {
    if (s !== st || !on) return tick0.call(s)
    const stick = st.stick, key = st.key; st.stick = [0, 0]; st.key = {}; back()
    sim(() => {
      if (steps % STEP === 0) { const n = steps / STEP, e = frames.get(n); if (e) { apply(e); frames.delete(n) } }
      st.lead = front(); st.auto = false; tick0.call(st)
      if (st.ask && --st.askT <= 0) P.answer.call(st, st.ask.tip ? 'fight' : 'skip', false)
      save()
    })
    st.stick = stick; st.key = key; steps++
  }

  /* ---------- pieces of the engine that must know about players ---------- */
  const own = {
    heroTick() {
      const h = st.me, n = seats[h.i]; if (!n.human) { st.auto = true; st.stick = [0, 0]; P.heroTick.call(st); st.auto = false; return }
      asLead(h, () => { st.stick = [n.x, n.z]; P.heroTick.call(st); st.stick = [0, 0] })
    },
    flow() { const was = st.ask; st.auto = !seats.some((n) => n.human && !n.auto); P.flow.call(st); st.auto = false; if (st.ask && st.ask !== was) st.askT = 600 }, // nobody answers for ten seconds: the party decides by its HP
    camera() { // the group's camera stays near the foes; a player who walks away from them must still see their own hero
      if (inside) return; P.camera.call(st); const h = st.party[mine], X = h.ox + h.dir * h.x, half = 0.5 / (st.K * st.proj(h.z)); st.sc.x = Math.min(X + half, Math.max(X - half, st.sc.x))
    },
    askTick() {},
    start() { if (inside || !on) return P.start.call(st); send({ t: 'again' }) },
    jump(n) { if (inside) proto.jump.call(st, n) },
    pick() {},
    press(k) { if (inside) return P.press.call(st, k); if (st.lead.dead || st.over) return false; if (k === 'attack') { fireAt = performance.now(); return true } if (k !== 'guard' && st.cool(k) > 0) return false; order(k); return true },
    potion() { if (inside) return P.potion.call(st); order('potion'); return true },
    answer(v) { if (inside) return P.answer.call(st, v, false); order(v) },
    wound(q) { return sim(() => P.wound.call(st, q)) },
  }
  for (const k of ['leaf', 'leafTick', 'spark', 'dust', 'thud', 'shoot', 'jolt']) own[k] = (...a) => loose(() => P[k].apply(st, a))
  const order = (c) => { if (cmds.length < 4 && !cmds.includes(c)) cmds.push(c) }
  /** Labels, messages and buttons wait until the step is over, and see the fight as this player does. */
  const late = new Proxy(ui, { get: (o, k) => typeof o[k] !== 'function' ? o[k] : (...a) => { if (!inside) return o[k](...a); if (quietRun && (k === 'hit' || k === 'say')) return; uiQ.push([k, a, st.me]) }, set: (o, k, v) => { o[k] = v; return true } })
  const view = () => { st.lead = st.party[mine]; st.auto = seats[mine].auto; st.take(st.lead) }
  const show = () => { view(); const q = uiQ; uiQ = []; const once = new Set(); for (const [k, a, h] of q) { if (k === 'sync') { if (once.has(k)) continue; once.add(k) } st.as(h, () => ui[k]?.(...a)) } st.take(st.lead) }

  /** Called by the game's own 60-per-second loop. */
  function tick() {
    if (!on) return chain.call(st)
    const have = avail * STEP - steps; if (have <= 0) { wait = true; return } if (wait && have < LEAD) return; wait = false
    const far = have > 45, n = have > LEAD + STEP + 3 ? 2 : 1, end = performance.now() + 12
    for (let i = 0; far ? steps < avail * STEP && performance.now() < end : i < n; i++) {
      quietRun = far; if (far) proto.tick.call(st); else chain.call(st); quietRun = false
      if (steps % (STEP * 20) === 0) send({ t: 'h', round, n: steps / STEP, h: print() })
      if (st.over === 170) { over = true; send({ t: 'over', round, n: steps / STEP | 0 }); break }
    }
    view(); st.camera(); show(); badge()
  }
  const buf = new DataView(new ArrayBuffer(8))
  /** Fingerprint of everything that decides the fight. */
  function print() {
    let h = 2166136261; const w = (v) => { h = Math.imul(h ^ v, 16777619) }, put = (v) => { buf.setFloat64(0, +v || 0); w(buf.getInt32(0)); w(buf.getInt32(4)) }, was = st.me; back()
    for (const v of [rng, st.wave, st.lock, st.pots, st.T, st.kills, st.marks.length, st.foes.length]) put(v)
    for (const q of st.party) for (const v of [q.x, q.ox, q.dir, q.z, q.hp, q.dead, q.f, q.mv?.len, q.stop, q.gait, seats[q.i].human, seats[q.i].auto]) put(v)
    for (const f of st.foes) for (const v of [f.e.x, f.e.y, f.e.vx, f.e.t, f.z, f.hp, f.cd, f.h?.i, f.dead]) put(v)
    st.take(was); return (h >>> 0).toString(16)
  }

  /** The same first moment for everybody: whatever ran behind the title screen is thrown away. */
  const KEEP = new Set(['i', 'd', 'nick', 'cls', 'equip', 'parts', 'drawList', 'flashT', 'glow', 'gradeCss', 'gradeRgb', 'blind'])
  function fresh(seed) {
    rng = seed | 0; steps = 0; avail = 0; frames.clear(); wait = true; uiQ = []; over = false; cmds = []; sent = ''; held = []; st.boss1 = null
    for (const n of seats) Object.assign(n, { human: false, auto: false, x: 0, z: 0 })
    for (const h of st.party) for (const k of Object.keys(h)) if (!KEEP.has(k)) delete h[k]
    st.lead = canon; st.me = canon; st.auto = false; st.policy = 'strong'; st.iO = 0; st.zlim = [60, 1950]
    sim(() => { P.start.call(st); st.me = canon; save() }); st.sc = { x: 500, z: 1 }; show()
  }
  function attach() {
    if (on) return; on = true; Object.assign(st, own, { tick }); st.ui = late
    Object.defineProperty(st, 'hooks', { configurable: true, value: Object.fromEntries(Object.entries(hooks0).map(([k, f]) => [k, (...a) => loose(() => f?.(...a))])) })
    const up = Object.getOwnPropertyDescriptor(proto, 'up').get // the camera looks after this player and whoever is near, not after someone far away
    Object.defineProperty(st, 'up', { configurable: true, get() { const L = up.call(st); if (inside) return L; const me = st.party[mine], X = me.ox + me.dir * me.x, near = L.filter((h) => h === me || Math.abs(h.ox + h.dir * h.x - X) < 1500); return near.length ? near : L } })
  }

  /* ---------- connection ---------- */
  let ws = null, room = null, name = '', keyOf = '', ready = false, tries = 0, ping = 0, gone = false, hereSent = false
  const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)) }
  function connect(first) {
    const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/coop`)
    s.onopen = () => { tries = 0; lost = false; send(first || { t: 'join', code: room.code, name, key: keyOf, round, have: on && !over ? avail : -1 }); badge() }
    s.onmessage = (e) => { if (s === ws) ON[(e = JSON.parse(e.data)).t]?.(e) }
    s.onclose = (e) => { if (s !== ws) return; if (e.code === 4000) { gone = true; lost = true; return badge('This player is open in another window') } if (!room) return lobby('Cannot reach the co-op server.'); lost = true; badge(); if (!gone) setTimeout(() => connect(), Math.min(5000, 500 * 2 ** tries++)) }
  }
  const ON = {
    key(m) { keyOf = m.key; try { sessionStorage.setItem('coop-key', JSON.stringify({ code: room?.code, key: keyOf })) } catch { /* private window */ } },
    room(m) { room = m; const me = m.players.find((p) => p.id === m.you); if (!me) return; mine = me.seat; if (seat >= 0 && !m.playing) { const i = seat; seat = -1; if (i !== me.seat && !m.players.some((p) => p.seat === i)) send({ t: 'seat', i }) } /* the class chosen in the city */ try { sessionStorage.setItem('coop-key', JSON.stringify({ code: m.code, key: keyOf })) } catch { /* private window */ } if (ready && !me.ready) send({ t: 'ready' }); names(); lobby(); badge() },
    start(m) {
      attach(); hereSent = false
      if (m.from === 0 || m.round !== round) { round = m.round; for (const p of [document.querySelector('.st .done')]) if (p) p.hidden = true; fresh(m.seed); start() }
      for (const [n, e] of m.log) if (n * STEP >= steps) frames.set(n, e); avail = m.upto; view(); names()
    },
    f(m) { if (m.e) frames.set(m.n, m.e); avail = m.n + 1 },
    pong(m) { ping = Math.round(performance.now() - m.at); badge() },
    desync(m) { console.warn('[coop] out of sync at turn', m.n); api.desync = m.n; badge() },
    err(m) { if (!room) { ws.onclose = null; ws.close() } lobby(m.m) },
  }
  setInterval(() => { // this player's input, at most 20 times a second and only when it changed
    if (!on || !room?.playing || over || document.hidden) return
    if (!hereSent && avail * STEP - steps < 40) { hereSent = true; send({ t: 'here' }) }
    const k = st.key, c = (v) => Math.max(-1, Math.min(1, v)), x = Math.round(c((k.r ? 1 : 0) - (k.l ? 1 : 0) + st.stick[0]) * 100), z = Math.round(c((k.u ? 1 : 0) - (k.d ? 1 : 0) + st.stick[1]) * 100)
    if (fireAt) { fireAt = 0; cmds.unshift('attack') } const now = x + ',' + z; if (now === sent && !cmds.length) return; sent = now; send({ t: 'in', round, x, z, c: cmds }); cmds = []
  }, 50)
  setInterval(() => send({ t: 'ping', at: performance.now() }), 2000)
  document.addEventListener('visibilitychange', () => { if (!on) return; sent = ''; cmds = []; if (document.hidden) { send({ t: 'away' }); hereSent = false } }) // phone put away: AUTO takes this hero until the player is back

  /* ---------- lobby and labels ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
  const css = el('style'); css.textContent = `
    #title.co { overflow:auto } #title.co > div { width:min(560px,100%); margin:auto 0 } #title.co .go, #title.co #keys, #title.co #lead { display:none } #title.co h1 { font-size:clamp(28px,6.4vmin,58px) } #title.co .mark { width:clamp(34px,7vmin,64px) }
    .co-box { display:grid; gap:12px; margin-top:16px } .co-box label { display:grid; gap:4px; font-size:14px; color:#c2d1da } .co-row { display:flex; gap:10px; flex-wrap:wrap; align-items:end }
    .co-box input { font:inherit; font-size:17px; height:48px; padding:0 12px; width:210px; max-width:100%; background:rgba(12,18,24,.85); color:#eaf3f7; border:1px solid rgba(200,226,240,.4); border-radius:0 } .co-box input.code { width:120px; text-transform:uppercase; letter-spacing:.16em }
    .co-box button { font:inherit; font-weight:600; font-size:16px; min-height:48px; padding:0 20px; border:1px solid rgba(200,226,240,.4); background:rgba(12,18,24,.78); color:#eaf3f7; cursor:pointer } .co-box button.main { background:#e9750c; border-color:#e9750c; color:#160b02 } .co-box button:hover:enabled { border-color:#fff } .co-box button:disabled { opacity:.55; cursor:default } .co-box :focus-visible { outline:2px solid #a9e4ff; outline-offset:2px }
    .co-code { font:italic 900 clamp(34px,8vmin,58px)/1 Impact,'Arial Black',sans-serif; letter-spacing:.1em; color:#ffb27a } .co-seats { display:grid; gap:6px } .co-seats button { display:flex; justify-content:space-between; gap:12px; align-items:center; width:100%; text-align:left } .co-seats button.me { border-color:#e9750c } .co-seats button:disabled { opacity:1 } .co-seats i { font-style:normal; font-weight:500; font-size:14px; color:#9db0bb } .co-seats i.ok { color:#8ff0b4 } .co-wait { font-weight:600; font-size:17px } .co-err { color:#ff9c8f; min-height:1.4em; font-size:15px }
    #co-net { position:absolute; left:50%; bottom:calc(max(14px,env(safe-area-inset-bottom)) + 76px); transform:translateX(-50%); font-size:13px; padding:3px 10px; background:rgba(12,18,24,.72); color:#c2d1da; pointer-events:none; z-index:3; white-space:nowrap } #co-net.bad { color:#ffb27a }
    .st.coop [data-n=fast], .st.coop [data-n=halt], .st.coop [data-n=again], .st.coop .way, .st.coop .pol, .st.coop [aria-label="Switch hero"], .st.coop [aria-label="Switch weapon"] { display:none !important }
    @media (max-height:430px) { .co-box { gap:7px; margin-top:8px } .co-box button, .co-box input { min-height:42px; height:42px } .co-seats { grid-template-columns:repeat(3,1fr) } .co-seats button { padding:0 10px; display:grid; gap:0; align-content:center } #title.co h1 { margin:4px 0 } #title.co .mark { display:none } }`
  document.head.append(css); title.classList.add('co'); document.body.classList.remove('deploy') // the rooms open while the 3D heroes still load
  const box = el('div', 'co-box'), st0 = document.querySelector('.st'), net = el('div'); net.id = 'co-net'; net.hidden = true; title.firstElementChild.append(box); st0.classList.add('coop'); st0.append(net)
  const button = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b }
  let nameIn, codeIn, code0 = (new URLSearchParams(location.search).get('coop') || '').toUpperCase(); if (!/^[A-Z2-9]{4}$/.test(code0)) code0 = ''
  try { name = localStorage.getItem('coop-name') || '' } catch { /* private window */ }

  function lobby(err = '') {
    if (room?.playing && on) return; const had = document.activeElement?.dataset?.f; box.replaceChildren()
    if (!room) {
      const go = (m) => { name = nameIn.value.trim() || 'Pilot'; code0 = codeIn.value.trim().toUpperCase(); try { localStorage.setItem('coop-name', name) } catch { /* private window */ } let old = {}; try { old = JSON.parse(sessionStorage.getItem('coop-key')) || {} } catch { /* none */ } connect({ ...m, name, code: code0, key: old.code === code0 ? old.key : undefined }) }
      nameIn = Object.assign(el('input'), { maxLength: 14, value: name, autocomplete: 'off' }); codeIn = Object.assign(el('input', 'code'), { maxLength: 4, value: code0, autocomplete: 'off', spellcheck: false }); nameIn.dataset.f = 'name'; codeIn.dataset.f = 'code'
      const a = el('label', '', 'Your name'), b = el('label', '', 'Room code'), r1 = el('div', 'co-row'), r2 = el('div', 'co-row'), join = () => codeIn.value.trim().length === 4 ? go({ t: 'join' }) : lobby('A room code has 4 letters or numbers.')
      a.append(nameIn); b.append(codeIn); r1.append(a); r2.append(b, button('Join room', join, code0 && 'main'), button('Create room', () => go({ t: 'create' }), !code0 && 'main'), button('Back to city', toCity)); codeIn.onkeydown = (e) => e.key === 'Enter' && join(); box.append(r1, r2)
    } else {
      const top = el('div', 'co-row'), link = location.origin + location.pathname + '?coop=' + room.code, copy = button('Copy invite link', async () => { try { await navigator.clipboard.writeText(link); copy.textContent = 'Copied' } catch { prompt('Invite link', link) } }); top.append(el('div', 'co-code', room.code), copy); const n = room.players.filter((p) => p.on).length, wait = el('div', 'co-wait', n < 3 ? `Waiting for party… ${n} of 3 players` : 'Party complete, 3 of 3 players'); wait.setAttribute('role', 'status')
      const list = el('div', 'co-seats'), here = room.players.filter((p) => p.on)
      SEAT.forEach((s, i) => { const p = here.find((q) => q.seat === i), b = button('', () => send({ t: 'seat', i }), p?.id === room.you ? 'me' : ''); b.append(el('span', '', s), el('i', p?.ready ? 'ok' : '', p ? `${p.name}${p.id === room.you ? ' (you)' : ''} · ${p.ready ? 'Ready' : 'Loading'}` : 'Free · AUTO plays it')); b.disabled = !!p; list.append(b) })
      const host = room.owner === room.you, all = here.every((p) => p.ready), go = button(host ? (all ? (n < 3 ? 'Start now' : 'Start') : 'Waiting for loading…') : 'Waiting for the room owner', () => send({ t: 'go' }), 'main'); go.disabled = !host || !all; const r = el('div', 'co-row'); r.append(go, button('Back to city', toCity)); box.append(top, wait, list, r)
    }
    const e = el('div', 'co-err', err); e.setAttribute('role', 'alert'); box.append(e); if (had) box.querySelector(`[data-f=${had}]`)?.focus()
  }
  function names() {
    const rows = document.querySelectorAll('.st .who .nk'), tags = document.querySelectorAll('.st .tag .nk')
    st.party.forEach((h, i) => { const p = room?.players.find((q) => q.seat === i && q.on); h.nick = p ? p.name : SEAT[i]; for (const n of [rows[i], tags[i]]) if (n) n.textContent = p ? p.name : SEAT[i] + ' (AUTO)' })
  }
  function badge(text) {
    net.hidden = !on; const far = avail * STEP - steps > 120, bad = lost || far || api.desync != null; net.classList.toggle('bad', bad)
    const t = text || (gone ? 'This player is open in another window' : lost ? 'Connection lost, reconnecting…' : far ? 'Catching up…' : api.desync != null ? `Room ${room?.code} · out of sync` : `Room ${room?.code} · ${ping} ms`); if (net.textContent !== t) net.textContent = t
  }
  const api = { get room() { return room }, get steps() { return steps }, get avail() { return avail }, get round() { return round }, seats, print, desync: null, auto: () => order('auto'), /** The field and the 3D heroes have loaded. */ loaded() { ready = true; if (room) send({ t: 'ready' }) }, get ws() { return ws } }
  game.net = api; lobby(); return api
}
