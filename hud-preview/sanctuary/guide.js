/* Finding the way, as in the Arctron city: name signs over the places (an arrow at the screen edge when a place is out of view),
 * a small map, a list of places, and a route that walks around whatever stands in the way, drawn on the ground. */
import * as THREE from 'three'

const CELL = 0.4, HALF = 18 * 1.75, N = Math.round(HALF * 2 / CELL)

export function createGuide({ world, cam, pos, camera, travel }) {
  // ---------- the grid: where the hero fits (read once, after world.seal)
  const open = new Uint8Array(N * N), mid = (i) => (i + 0.5) * CELL - HALF, cell = (v) => Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / CELL)))
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) open[j * N + i] = world.walk(mid(i), mid(j)) ? 1 : 0
  const free = (i, j) => i >= 0 && j >= 0 && i < N && j < N && open[j * N + i] === 1
  const clear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.12); for (let k = 1; k <= n; k++) if (!world.walk(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) return false; return true }
  /** The nearest cell that can be stood on. */
  const nearest = (x, z) => { const ci = cell(x), cj = cell(z); for (let r = 0; r < 24; r++) { let best = null, bd = Infinity; for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) === r && free(i, j)) { const d = Math.hypot(mid(i) - x, mid(j) - z); if (d < bd) { bd = d; best = [i, j] } } if (best) return best } return null }

  /** A* over the grid, then pulled straight. Returns points to walk through, or null. */
  function path(x0, z0, x1, z1) {
    const a = nearest(x0, z0), b = nearest(x1, z1); if (!a || !b) return null
    const start = a[1] * N + a[0], end = b[1] * N + b[0], g = new Float32Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), heap = [[0, start]]
    const push = (f, k) => { let c = heap.push([f, k]) - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p } }
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { let s = c; for (const k of [c * 2 + 1, c * 2 + 2]) if (k < heap.length && heap[k][0] < heap[s][0]) s = k; if (s === c) break; [heap[s], heap[c]] = [heap[c], heap[s]]; c = s } } return top[1] }
    g[start] = 0
    while (heap.length) {
      const k = pop(); if (done[k]) continue; done[k] = 1; if (k === end) break
      const i = k % N, j = (k / N) | 0
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!(di || dj) || !free(i + di, j + dj) || (di && dj && !(free(i + di, j) && free(i, j + dj)))) continue
        const m = (j + dj) * N + i + di, tight = free(i + di * 2, j + dj * 2) ? 0 : 0.35, cost = g[k] + Math.hypot(di, dj) + tight   // keep a little away from things
        if (cost < g[m]) { g[m] = cost; from[m] = k; push(cost + Math.hypot(i + di - b[0], j + dj - b[1]), m) }
      }
    }
    if (!done[end]) return null
    const cells = []; for (let k = end; k >= 0; k = from[k]) cells.unshift(new THREE.Vector3(mid(k % N), 0, mid((k / N) | 0)))
    const out = []; let at = new THREE.Vector3(x0, 0, z0)
    for (let i = 0; i < cells.length; i++) if (i === cells.length - 1 || !clear(at.x, at.z, cells[i + 1].x, cells[i + 1].z)) { out.push(cells[i]); at = cells[i] }
    return out
  }

  // ---------- the route on the ground: chevrons that run toward the goal
  const chevron = new THREE.Shape([[0, 0.2], [0.17, -0.06], [0.09, -0.1], [0, 0.05], [-0.09, -0.1], [-0.17, -0.06]].map((p) => new THREE.Vector2(...p)))
  const flat = new THREE.ShapeGeometry(chevron); flat.rotateX(-Math.PI / 2); flat.rotateY(Math.PI)   // tip toward +z
  const trail = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ color: 0x8ff6ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 90), dot = new THREE.Object3D()
  trail.frustumCulled = false; trail.count = 0; trail.renderOrder = 4
  function draw(route, t) {
    let n = 0; if (route?.length) { let a = pos, carry = 0.7 - ((t * 1.6) % 0.62)
      for (const b of route) { const len = Math.hypot(b.x - a.x, b.z - a.z); let d = carry
        for (; d < len && n < 90; d += 0.62) { dot.position.set(a.x + (b.x - a.x) * d / len, 0.2, a.z + (b.z - a.z) * d / len); dot.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); dot.updateMatrix(); trail.setMatrixAt(n++, dot.matrix) }
        carry = d - len; a = b } }
    trail.count = n; trail.instanceMatrix.needsUpdate = true
  }

  // ---------- signs over the places
  const colour = { shop: '#6fe3ff', forge: '#ffa85a', quest: '#ffd86a', gate: '#c66bff' }
  const signs = world.spots.map((s) => { const b = document.createElement('button'); b.className = 'sign'; b.style.setProperty('--c', colour[s.id]); b.innerHTML = `<i>▲</i><b>${s.name}</b><small></small>`; b.onclick = () => travel(s); document.body.append(b); return { s, b, arrow: b.firstChild, far: b.lastChild } })
  const v = new THREE.Vector3()
  function place() {
    const w = innerWidth, h = innerHeight, low = h < 500, mx = low ? 58 : 75, top = low ? 92 : 140, under = low ? 36 : 150, box = map.getBoundingClientRect()   // a short screen (phone on its side) has less to spare
    for (const { s, b, arrow, far } of signs) {
      v.set(s.x, 2.9, s.z).project(camera); const behind = v.z > 1
      let x = (v.x * (behind ? -1 : 1) + 1) / 2 * w, y = (1 - v.y * (behind ? -1 : 1)) / 2 * h
      const d = Math.hypot(s.x - pos.x, s.z - pos.z), off = behind || x < mx || x > w - mx || y < top || y > h - under
      if (off) { const cx = w / 2, cy = (top + h - under) / 2, dx = x - cx, dy = y - cy, k = Math.min((cx - mx) / Math.abs(dx || 1), (h - under - top) / 2 / Math.abs(dy || 1), 1); x = cx + dx * k; y = cy + dy * k; arrow.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)` }
      if (x > box.left - 62 && y < box.bottom + 26) { if (y > box.bottom - 30) y = box.bottom + 26; else x = box.left - 62 }     // never under the map
      b.classList.toggle('off', off); b.hidden = d < 1.6; far.textContent = Math.round(d) + ' m'
      b.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`
    }
  }

  // ---------- the small map
  const map = document.getElementById('mini'), M = 300, k = M / (HALF * 2 - 6), at = (v) => (v + HALF - 3) * k   // the isle, without the empty margin
  map.width = map.height = M
  const base = document.createElement('canvas'); base.width = base.height = M
  { const x = base.getContext('2d'); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (open[j * N + i]) { x.fillStyle = '#4a3b86'; x.fillRect(at(mid(i) - CELL / 2), at(mid(j) - CELL / 2), CELL * k + 1, CELL * k + 1) } }
  const x2 = map.getContext('2d')
  function mini(route, heading) {
    x2.clearRect(0, 0, M, M); x2.drawImage(base, 0, 0)
    if (route?.length) { x2.strokeStyle = '#8ff6ff'; x2.lineWidth = 4; x2.setLineDash([8, 7]); x2.beginPath(); x2.moveTo(at(pos.x), at(pos.z)); for (const p of route) x2.lineTo(at(p.x), at(p.z)); x2.stroke(); x2.setLineDash([]) }
    for (const s of world.spots) { x2.fillStyle = colour[s.id]; x2.beginPath(); x2.arc(at(s.x), at(s.z), 10, 0, 7); x2.fill() }
    x2.save(); x2.translate(at(pos.x), at(pos.z)); x2.rotate(Math.PI - heading); x2.fillStyle = '#fff'; x2.beginPath(); x2.moveTo(0, -13); x2.lineTo(9, 10); x2.lineTo(0, 5); x2.lineTo(-9, 10); x2.fill(); x2.restore()
  }
  map.onclick = (e) => { const r = map.getBoundingClientRect(); travel({ x: (e.clientX - r.left) / r.width * M / k - HALF + 3, z: (e.clientY - r.top) / r.height * M / k - HALF + 3 }) }

  return { path, trail, colour, update(route, t, heading) { draw(route, t); place(); mini(route, heading) } }
}
