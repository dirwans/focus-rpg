/* CO-OP DEMO — rooms for the Arctron field. No accounts, no saves, no rewards: a name and a room code only.
 * The server does not simulate the fight. It is the clock: every TURN ms it sends all players the same numbered list of
 * inputs, and every phone runs the same fight from the same seed (hud-preview/city/coop.js). Nobody is the host. */
import { WebSocketServer } from 'ws'
import { randomBytes, randomInt } from 'node:crypto'

const SEATS = 3, MAX_ROOMS = 200, MAX_TURNS = 20 * 60 * 60, KEEP = 120000 // a room without players is kept for two minutes
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O, 1/I/L
const CMDS = new Set(['attack', 'guard', 'medium', 'back', 'diag', 'special', 'heavy', 'potion', 'auto', 'fight', 'skip'])
const axis = (v) => Number.isFinite(v) ? Math.max(-100, Math.min(100, Math.round(v))) : 0
const nameOf = (v) => String(v ?? '').replace(/[\p{C}<>&]/gu, '').trim().slice(0, 14) || 'Pilot'

export function attachCoop(server, { path = '/api/coop', turn: TURN = 50 } = {}) { // turn: only the tests use another clock
  const rooms = new Map(), wss = new WebSocketServer({ noServer: true, maxPayload: 2048 })
  server.on('upgrade', (req, sock, head) => {
    if (new URL(req.url, 'http://x').pathname !== path) return sock.destroy()
    wss.handleUpgrade(req, sock, head, (ws) => wss.emit('connection', ws))
  })

  const send = (ws, m) => { if (ws?.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m)) }
  const all = (r, m) => { const s = JSON.stringify(m); for (const p of r.players) if (p.live) send(p.ws, s) }
  const tell = (r) => { for (const p of r.players) send(p.ws, { t: 'room', code: r.code, you: p.id, owner: r.owner, playing: r.playing, players: r.players.map(({ id, name, seat, ready, ws }) => ({ id, name, seat, ready, on: !!ws })) }) }
  const freeSeat = (r) => [0, 1, 2].find((i) => !r.players.some((p) => p.seat === i)) ?? -1

  /** Hand a player the running fight: everything (new page) or only what was missed (dropped connection). */
  function hand(r, p, have = -1) {
    const from = have >= 0 && have <= r.turn ? have : 0
    send(p.ws, { t: 'start', round: r.round, seed: r.seed, from, upto: r.turn, log: r.log.filter(([n]) => n >= from) }); p.live = true
  }
  function begin(r) {
    clearInterval(r.timer); r.round++; r.seed = randomInt(1, 2 ** 31); r.turn = 0; r.log = []; r.hash = new Map(); r.playing = true
    r.next = r.players.filter((p) => p.ws && p.ready).map((p) => [p.seat, 'on'])
    for (const p of r.players) if (p.ready) hand(r, p)
    let at = performance.now(); tell(r)
    r.timer = setInterval(() => {
      if (!r.players.some((p) => p.ws)) { at = performance.now(); return } // nobody there: the fight waits
      for (let k = 0; performance.now() - at >= TURN && k < 5; k++) { at += TURN; turn(r); if (!r.playing) return }
      if (performance.now() - at > 1000) at = performance.now()
    }, 10)
  }
  function turn(r) {
    const e = r.next; r.next = []; for (const p of r.players) if (p.in) { e.push([p.seat, ...p.in]); p.in = null }
    if (e.length) r.log.push([r.turn, e]); all(r, e.length ? { t: 'f', n: r.turn, e } : { t: 'f', n: r.turn }); r.turn++
    if (r.turn >= MAX_TURNS) stop(r)
  }
  function stop(r) { clearInterval(r.timer); r.playing = false; for (const p of r.players) p.live = false; tell(r) }
  function away(r, p) { p.in = null; if (r.playing && p.here) r.next.push([p.seat, 'off']); p.here = false }
  function drop(r, p) {
    away(r, p); p.ws = null; p.live = false; if (!r.playing) r.players = r.players.filter((q) => q !== p)
    if (r.owner === p.id) r.owner = r.players.find((q) => q.ws)?.id ?? r.owner; if (!r.players.some((q) => q.ws)) r.empty = Date.now(); tell(r)
  }
  const tidy = setInterval(() => { for (const [c, r] of rooms) if (!r.players.some((p) => p.ws) && Date.now() - r.empty > KEEP) { clearInterval(r.timer); rooms.delete(c) } }, 15000); tidy.unref()

  wss.on('connection', (ws) => {
    let r = null, p = null, budget = 60, alive = true; const fail = (m) => send(ws, { t: 'err', m })
    const refill = setInterval(() => { budget = 60 }, 1000), beat = setInterval(() => { if (!alive) return ws.terminate(); alive = false; ws.ping() }, 10000)
    ws.on('pong', () => { alive = true }); ws.on('error', () => {})
    ws.on('close', () => { clearInterval(refill); clearInterval(beat); if (p?.ws === ws) drop(r, p) })
    const enter = (room, name) => { r = room; p = { id: randomBytes(4).toString('hex'), key: randomBytes(12).toString('hex'), name: nameOf(name), seat: freeSeat(r), ready: false, live: false, here: false, in: null, ws }; r.players.push(p); r.owner ??= p.id; send(ws, { t: 'key', key: p.key }); tell(r) }
    const ON = {
      create(m) {
        if (r) return; if (rooms.size >= MAX_ROOMS) return fail('The server is full. Try again later.')
        let code; do code = Array.from({ length: 4 }, () => ABC[randomInt(ABC.length)]).join(''); while (rooms.has(code))
        const room = { code, players: [], owner: null, playing: false, round: 0, turn: 0, log: [], next: [], hash: new Map(), empty: Date.now() }; rooms.set(code, room); enter(room, m.name)
      },
      join(m) {
        if (r) return; const room = rooms.get(String(m.code || '').toUpperCase()); if (!room) return fail('No room with this code.')
        const old = m.key && room.players.find((q) => q.key === m.key)
        if (old) { if (old.ws) { old.ws.close(4000, 'replaced'); away(room, old) } r = room; p = old; p.ws = ws; p.live = false; send(ws, { t: 'key', key: p.key }); if (r.playing && p.ready && m.round === r.round) hand(r, p, m.have); else p.ready = false; return tell(r) }
        if (room.players.length >= SEATS) { const gone = room.players.find((q) => !q.ws); if (!gone) return fail('This room is full.'); room.players = room.players.filter((q) => q !== gone); if (room.owner === gone.id) room.owner = null }
        enter(room, m.name)
      },
      seat(m) { if (!r.playing && [0, 1, 2].includes(m.i) && !r.players.some((q) => q.seat === m.i)) { p.seat = m.i; tell(r) } },
      ready() { p.ready = true; if (r.playing && !p.live) hand(r, p); tell(r) },
      go() { if (p.id !== r.owner || r.playing) return; if (r.players.some((q) => q.ws && !q.ready)) return fail('Wait until everyone has loaded.'); for (const q of r.players) q.here = !!q.ws; begin(r) },
      again() { if (!r.playing && r.round) ON.goAny() },
      goAny() { for (const q of r.players) q.here = !!q.ws && q.ready; begin(r) },
      over(m) { if (r.playing && m.round === r.round && m.n <= r.turn) stop(r) },
      here() { if (r.playing && p.live && !p.here) { p.here = true; r.next.push([p.seat, 'on']) } },
      away() { if (p.here) away(r, p) },
      in(m) {
        if (!r.playing || !p.here || m.round !== r.round) return; const c = Array.isArray(m.c) ? m.c.filter((q) => CMDS.has(q)).slice(0, 4) : []
        p.in = [axis(m.x), axis(m.z), [...(p.in?.[2] || []), ...c].slice(0, 6)]
      },
      h(m) { // every phone reports a fingerprint of its fight once a second; they must be equal
        if (!r.playing || m.round !== r.round || !Number.isInteger(m.n)) return; const was = r.hash.get(m.n)
        if (was === undefined) { r.hash.set(m.n, m.h); if (r.hash.size > 400) r.hash.delete(r.hash.keys().next().value) } else if (was !== m.h) { console.warn(`[coop] ${r.code} out of sync at turn ${m.n}`); all(r, { t: 'desync', n: m.n }) }
      },
    }
    ws.on('message', (raw) => {
      if (--budget < 0) return; let m; try { m = JSON.parse(raw) } catch { return } if (!m || typeof m !== 'object') return
      if (m.t === 'ping') return send(ws, { t: 'pong', at: m.at }); if (m.t === 'goAny' || !Object.hasOwn(ON, m.t)) return
      if (m.t !== 'create' && m.t !== 'join' && (!r || p.ws !== ws)) return; ON[m.t](m)
    })
  })
  return { rooms, wss }
}
