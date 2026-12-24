// node hud-preview/arcade-rig/city-map.test.mjs — kabeh panggonan kutha kudu iso diparani, lan awak ora tau mlebu alangan
import '../../src/arcade-rig/world-nav.js'
import '../../src/arcade-rig/city-map.js'
import assert from 'node:assert/strict'
const M = globalThis.ArcadeCityMap
let slow = 0, pairs = 0
for (const a of [M.SPAWN, ...M.PLACES]) for (const b of M.PLACES) {
  if (a === b) continue
  let [x, z] = M.push(a.px ?? a.x, a.pz ?? a.z), i = 0, n = 0
  const t = performance.now(), R = M.route(x, z, b.px, b.pz); slow = Math.max(slow, performance.now() - t)
  while (i < R.length && n < 4000) { const dx = R[i][0] - x, dz = R[i][1] - z, l = Math.hypot(dx, dz); if (l < 30) { i++; continue } const v = Math.min(17, l); [x, z] = M.push(x + dx / l * v, z + dz / l * v * 0.85); n++; assert(M.clear(x, z) > 60, `mlebu alangan ${a.id}->${b.id}`) }
  assert.equal(M.near(x, z)?.id, b.id, `${a.id || 'spawn'} -> ${b.id}: tekan ${x | 0},${z | 0}`); pairs++
}
let x = M.SPAWN.x, z = M.SPAWN.z, min = 1e9, A = 0
for (let i = 0; i < 200000; i++) { if (i % 150 === 0) A = Math.random() * 6.283; [x, z] = M.push(x + Math.cos(A) * 17, z + Math.sin(A) * 14); min = Math.min(min, M.clear(x, z)) }
assert(min > 60, 'mlaku acak nembus alangan: ' + min)
console.log(`OK: ${M.PLACES.length} panggonan, ${pairs} rute, golek dalan paling suwe ${slow.toFixed(1)} ms, jarak paling mepet ${min.toFixed(0)}`)
