/* Celestra Sanctuary: a floating isle, myth (white-violet stone, spires, trees) and sci-fi (energy lanes, holograms).
 * The island is a kit: ground painted on a canvas plus a few props. Another faction = another THEME and other landmarks. */
import * as THREE from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

export const THEME = {
  grass: ['#1e3f46', '#28505a', '#35646a', '#17323c'], stone: ['#55506e', '#4a4563', '#625d7c', '#3d3956'],
  rock: 0x413a5c, rockDark: 0x231e38, white: 0xcfc8e0, trim: 0x8a7fae, gold: 0xd8b56a,
  energy: '#a63cff', energy2: '#2fc4f0', leaf: [0xd56aa8, 0xa878e0, 0xe890b8], crystal: 0xb06cff,
}

let seed = 7
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647) }
const pick = (l) => l[Math.floor(rnd() * l.length)]
const TAU = Math.PI * 2
/** How far apart things stand (K) and how wide the plaza is (PL). Room for a crowd: the isle is about 27 m in every direction. */
export const K = 1.75, PL = 1.65
/** Where the ground gives way to open space, metres from the middle, by angle (x = sin, z = cos). The same formula is in the ground shader. */
const radius = (a) => K * (15.2 + Math.sin(a * 3 + 1.3) * 0.9 + Math.sin(a * 7) * 0.45 + Math.sin(a * 13 + 2) * 0.2)
const SIZE = 36 * K // metres covered by the painted ground
const POOL = { x: -15.5, z: 10, rx: 4, rz: 3.2 }
/** 0 in the middle of the pool, 1 on its bank. */
const inPool = (x, z) => Math.hypot((x - POOL.x) / POOL.rx, (z - POOL.z) / POOL.rz)

/** The roads from the middle of the plaza: temple, war gate, forge, market. */
const ROADS = [[0, -20], [0, 20], [-16.5, 2], [16.5, 4.5]]
/** d metres down a road, `side` metres off it; the road winds a little. */
const along = (x1, z1, d, side) => { const l = Math.hypot(x1, z1), ux = x1 / l, uz = z1 / l, o = side + Math.sin(d * 0.85) * 0.22 * Math.min(1, Math.max(0, d - 4)); return [ux * d - uz * o, uz * d + ux * o] }

// ---------------------------------------------------------------- painted ground
function paint() {
  const N = 2560, k = N / SIZE, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c }
  const col = mk(), glow = mk(), g = col.getContext('2d'), e = glow.getContext('2d')
  for (const x of [g, e]) { x.translate(N / 2, N / 2); x.scale(k, k) } // metres, +z down
  e.fillStyle = '#000'; e.fillRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE)
  g.fillStyle = THEME.grass[0]; g.fillRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE)
  for (let i = 0; i < 7000; i++) { g.fillStyle = pick(THEME.grass); g.globalAlpha = rnd(0.12, 0.4); g.beginPath(); g.ellipse(rnd(-18, 18) * K, rnd(-18, 18) * K, rnd(0.15, 1.1), rnd(0.1, 0.7), rnd(0, 3), 0, TAU); g.fill() }
  g.lineCap = 'round'
  for (let i = 0; i < 22000; i++) { const x = rnd(-18, 18) * K, z = rnd(-18, 18) * K; g.strokeStyle = pick(THEME.grass); g.globalAlpha = 0.75; g.lineWidth = 0.025; g.beginPath(); g.moveTo(x, z); g.lineTo(x + rnd(-0.06, 0.06), z - rnd(0.08, 0.2)); g.stroke() }
  g.globalAlpha = 1
  const blot = (x, z, r, color, alpha) => { g.fillStyle = color; g.globalAlpha = alpha; g.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * TAU, q = r * rnd(0.55, 1.35); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, z + Math.sin(a) * q) } g.fill(); g.globalAlpha = 1 }
  for (const [x1, z1] of ROADS) { const len = Math.hypot(x1, z1); for (let d = 0; d < len; d += 0.16) { const [x, z] = along(x1, z1, d, 0); for (let k = 0; k < 3; k++) blot(x + rnd(-1, 1), z + rnd(-1, 1), rnd(0.15, 0.5), pick(['#2b2740', '#221f36', '#34304a']), 0.55) } }
  for (let i = 0; i < 1900; i++) { const a = rnd(0, TAU), r = Math.sqrt(rnd()) * 5.9 * PL; blot(Math.cos(a) * r, Math.sin(a) * r, rnd(0.15, 0.55), pick(['#2b2740', '#221f36', '#34304a']), 0.6) }
  for (let i = 0; i < 700; i++) blot(rnd(-13, 13) * K, rnd(-13, 13) * K, rnd(0.2, 0.9), pick(['#262238', '#1a2f33', '#3a3452']), rnd(0.25, 0.55))
  // veins: jagged, thin, branching, never a whole line
  const veins = [], vein = (x, z, a, n, color) => { for (let i = 0; i < n; i++) { veins.push([x, z, color]); const nx = x + Math.cos(a) * 0.17, nz = z + Math.sin(a) * 0.17, w = 0.05 * (1 - i / n) + 0.008; for (const [ctx, lw, al] of [[e, w * 4, 0.16], [e, w, 0.95], [g, w * 0.8, 0.8]]) { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.globalAlpha = al; ctx.beginPath(); ctx.moveTo(x, z); ctx.lineTo(nx, nz); ctx.stroke(); ctx.globalAlpha = 1 } x = nx; z = nz; a += rnd(-0.9, 0.9); if (rnd() < 0.1 && n - i > 4) vein(x, z, a + rnd(0.8, 1.5) * (rnd() < 0.5 ? 1 : -1), Math.floor((n - i) / 2), color) } }
  for (const [x1, z1] of ROADS) { const len = Math.hypot(x1, z1), a = Math.atan2(z1, x1); for (let d = 5.6 * PL; d < len - 0.6; d += 1.3) { const [x, z] = along(x1, z1, d, rnd(-0.7, 0.7)); vein(x, z, a + rnd(-0.5, 0.5), Math.floor(rnd(4, 11)), rnd() < 0.7 ? THEME.energy : THEME.energy2) } }
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rnd(-0.12, 0.12), r = rnd(5.1, 5.5) * PL; vein(Math.cos(a) * r, Math.sin(a) * r, a + rnd(-0.4, 0.4), Math.floor(rnd(4, 12)), i % 3 ? THEME.energy : THEME.energy2) }
  // worn detail: grain over everything, cracks, pebbles beside the roads and moss on the joints
  g.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 200000; i++) { const x = rnd(-18, 18) * K, z = rnd(-18, 18) * K, d = rnd(0.015, 0.05); g.fillStyle = rnd() < 0.5 ? 'rgba(12,8,30,.28)' : 'rgba(205,195,255,.16)'; g.fillRect(x, z, d, d) }
  g.strokeStyle = 'rgba(14,10,34,.6)'; g.lineWidth = 0.022
  for (let i = 0; i < 700; i++) { let x = rnd(-11, 11) * K, z = rnd(-11, 11) * K; if (Math.hypot(x, z) > 5.2 * PL && Math.abs(x) > 1.2) continue; g.beginPath(); g.moveTo(x, z); for (let k = 0; k < 4; k++) { x += rnd(-0.16, 0.16); z += rnd(-0.16, 0.16); g.lineTo(x, z) } g.stroke() }
  for (let i = 0; i < 700; i++) { const a = rnd(0, TAU), onRing = i % 2, r = onRing ? rnd(5.15, 5.7) * PL : rnd(2, 11), x = onRing ? Math.cos(a) * r : (rnd() < 0.5 ? -1 : 1) * rnd(1.3, 1.75), z = onRing ? Math.sin(a) * r : rnd(-8, 11) * K, w = rnd(0.03, 0.11)
    g.fillStyle = 'rgba(10,8,26,.5)'; g.beginPath(); g.ellipse(x, z + w * 0.4, w, w * 0.7, 0, 0, TAU); g.fill(); g.fillStyle = pick(THEME.stone); g.beginPath(); g.ellipse(x, z, w, w * 0.7, rnd(0, 3), 0, TAU); g.fill() }
  for (let i = 0; i < 1500; i++) { const a = rnd(0, TAU), r = rnd(4.7, 5.35) * PL; const onRoad = i % 2, x = onRoad ? (rnd() < 0.5 ? -1 : 1) * rnd(0.95, 1.35) : Math.cos(a) * r, z = onRoad ? rnd(-8, 11) * K : Math.sin(a) * r; g.fillStyle = pick(THEME.grass); g.globalAlpha = 0.65; g.beginPath(); g.ellipse(x, z, rnd(0.03, 0.12), rnd(0.02, 0.07), rnd(0, 3), 0, TAU); g.fill(); g.globalAlpha = 1 }
  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
  return { veins, map: tex(col), glow: tex(glow), normal: tex(relief(col, 3.2), false) }
}

/** Normal map of a painting: what is lighter stands higher. */
function relief(src, strength) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, N, N)
  const d = x.getImageData(0, 0, N, N).data, out = x.createImageData(N, N), h = (i, j) => { const k = (((j + N) % N) * N + ((i + N) % N)) * 4; return (d[k] + d[k + 1] + d[k + 2]) / 765 }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = (h(i - 1, j) - h(i + 1, j)) * strength, dy = (h(i, j + 1) - h(i, j - 1)) * strength, l = Math.hypot(dx, dy, 1), k = (j * N + i) * 4; out.data[k] = (dx / l * 0.5 + 0.5) * 255; out.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[k + 3] = 255 }
  x.putImageData(out, 0, 0); return c
}

/** A tile of rough stone: blotches, strata and cracks. */
function stoneTile() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')
  x.fillStyle = '#8c8c8c'; x.fillRect(0, 0, N, N)
  const wrap = (px, py, draw) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) draw(px + ox, py + oy) }
  for (let i = 0; i < 420; i++) { const v = Math.floor(rnd(70, 200)), rx = rnd(8, 60), ry = rx * rnd(0.3, 0.8), a = rnd(-0.3, 0.3); x.fillStyle = `rgba(${v},${v},${v},.35)`; wrap(rnd(0, N), rnd(0, N), (px, py) => { x.beginPath(); x.ellipse(px, py, rx, ry, a, 0, TAU); x.fill() }) }
  for (let i = 0; i < 26000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(30,30,30,.35)' : 'rgba(225,225,225,.28)'; const d = rnd(1, 3); x.fillRect(rnd(0, N), rnd(0, N), d, d) }
  for (let i = 0; i < 46; i++) { let px = rnd(0, N), py = rnd(0, N); const pts = [[px, py]]; for (let k = 0; k < 6; k++) { px += rnd(-26, 26); py += rnd(-14, 26); pts.push([px, py]) } for (const [col, w, o] of [['rgba(25,25,25,.75)', 2.5, 0], ['rgba(230,230,230,.4)', 1.2, 2.5]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](a + o, b + o)); x.stroke() } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t
}

/** Wrap a material in the stone tile from three sides (no UVs needed), with moss on what faces up. */
function stony(material, tile, scale, moss) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uStone = { value: tile }; sh.uniforms.uMoss = { value: new THREE.Color(moss ?? 0) }
    sh.vertexShader = 'varying vec3 vW; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);')
    sh.fragmentShader = 'uniform sampler2D uStone; uniform vec3 uMoss; varying vec3 vW; varying vec3 vWn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 bw = pow(abs(normalize(vWn)), vec3(4.)); bw /= bw.x + bw.y + bw.z;
      float st = dot(bw, vec3(texture2D(uStone, vW.zy * ${scale.toFixed(3)}).r, texture2D(uStone, vW.xz * ${scale.toFixed(3)}).r, texture2D(uStone, vW.xy * ${scale.toFixed(3)}).r));
      diffuseColor.rgb *= .25 + st * 2.6;
      ${moss ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uMoss * (.5 + st * 1.6), smoothstep(.55, .9, vWn.y + (st - .28) * 1.4));' : ''}`)
  }
  material.customProgramCacheKey = () => 'stony' + scale + (moss ?? '')
  return material
}

/** A cut crystal: six uneven sides, a point at each end. */
function prism(r, h, top, bottom) {
  const n = 6, ring = [...Array(n)].map((_, i) => { const a = i / n * TAU + rnd(-0.18, 0.18), q = r * rnd(0.8, 1.15); return [Math.sin(a) * q, Math.cos(a) * q] }), P = []
  const at = (i, y, k = 1) => { const [x, z] = ring[i % n]; return [x * k, y, z * k] }, hi = h / 2, lo = -h / 2
  for (let i = 0; i < n; i++) { const a = at(i, lo, 0.8), b = at(i + 1, lo, 0.8), c = at(i + 1, hi), d = at(i, hi)
    P.push(...a, ...b, ...c, ...a, ...c, ...d, ...d, ...c, 0.06, hi + top, 0, ...b, ...a, -0.04, lo - bottom, 0) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g
}

/** Glassy crystal: dark depth, veins of light drifting inside, bright edges and glints. */
function crystalGlass(time, deep, lit, rim) {
  return new THREE.ShaderMaterial({ uniforms: { t: time, deep: { value: new THREE.Color(deep) }, lit: { value: new THREE.Color(lit) }, rim: { value: new THREE.Color(rim) } },
    vertexShader: 'varying vec3 l, nw, e; void main(){ l = position; vec4 w = modelMatrix * vec4(position, 1.); nw = normalize(mat3(modelMatrix) * normal); e = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t; uniform vec3 deep, lit, rim; varying vec3 l, nw, e;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y), mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+1.), f.x), f.y), f.z); }
      void main(){ vec3 N = normalize(nw), V = normalize(e); float fr = pow(1. - abs(dot(N, V)), 3.);
        vec3 q = l - V * .7;                                                             // seen below the surface
        float a = n(q * 1.5 + vec3(0., -t * .35, 0.)), b = n(q * 3.4 + vec3(t * .2, -t * .6, 0.));
        float cloud = smoothstep(.42, .95, a * .7 + b * .45);
        float lamp = max(0., dot(N, normalize(vec3(-.4, .7, .6))));
        float tall = smoothstep(-3., 2.5, l.y);
        vec3 c = mix(deep * .25, deep * 1.7, lamp * lamp) + lit * cloud * (.35 + .5 * (1. - tall));
        c += rim * fr * .75 + vec3(.85, .9, 1.) * pow(max(0., dot(reflect(-V, N), normalize(vec3(-.3, .8, .5)))), 60.) * .7;
        c += lit * pow(max(0., sin(l.y * 1.6 - t * 1.8)), 30.) * .35;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })
}

/** A tube along a curve that gets thinner toward its end. */
function sweep(points, r0, r1, seg = 40) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(curve, seg, 1, 8), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3()
  for (let i = 0; i <= seg; i++) { curve.getPointAt(i / seg, c); const r = r0 + (r1 - r0) * i / seg; for (let j = 0; j <= 8; j++) { const k = i * 9 + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z) } }
  return g
}

/** The wrought pieces of a Celestra post: a stepped foot, a fluted shaft, two gilt vines, collars; and the crescent crown of a lamp. */
function ironwork() {
  const lathe = (pts, flute = 0) => { const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 32), p = g.attributes.position; if (flute) for (let i = 0; i < p.count; i++) { const k = 1 + flute * Math.cos(Math.atan2(p.getX(i), p.getZ(i)) * 8); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } g.computeVertexNormals(); return g }
  const collar = (r, y) => { const g = new THREE.TorusGeometry(r, 0.018, 8, 28); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g }
  const helix = (off) => sweep([...Array(29)].map((_, i) => { const f = i / 28, a = off + f * TAU * 2.2, r = 0.105 - 0.035 * f; return [Math.sin(a) * r, 0.3 + f * 1.2, Math.cos(a) * r] }), 0.022, 0.009, 90)
  const turned = (list, a) => list.map((g) => { g.rotateY(a); return g })
  const flat = (list) => mergeGeometries(list.map((g) => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h }))
  const dark = flat([lathe([[0.001, 0], [0.31, 0], [0.3, 0.06], [0.23, 0.08], [0.22, 0.14], [0.14, 0.19], [0.13, 0.25], [0.09, 0.32]]), lathe([[0.085, 0.3], [0.058, 0.55], [0.044, 1.05], [0.056, 1.42], [0.095, 1.5], [0.085, 1.54], [0.04, 1.6], [0.001, 1.62]], 0.16)])
  const gilt = [helix(0), helix(Math.PI), collar(0.25, 0.075), collar(0.098, 0.32), collar(0.062, 1.04), collar(0.1, 1.51)], crown = []
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU
    crown.push(...turned([sweep([[0.05, 1.54, 0], [0.22, 1.64, 0], [0.27, 1.86, 0], [0.2, 2.04, 0], [0.09, 2.13, 0]], 0.028, 0.004), sweep([[0.21, 1.64, 0], [0.33, 1.66, 0], [0.38, 1.78, 0], [0.32, 1.84, 0]], 0.014, 0.003, 24)], a)) }
  return { dark, gilt: flat(gilt), crown: flat(crown) }
}

// ---------------------------------------------------------------- helpers
const glowDot = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return (t = new THREE.CanvasTexture(c)) } })()
export const halo = (color, size, opacity = 0.7) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s }

/** Living energy: swirl for gates, falling streaks for water. */
export function flow(time, a, b, kind) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
    uniforms: { t: time, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t; uniform vec3 a, b; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + 1.), f.x), f.y); }
      void main(){ ${kind === 'water'
        ? 'float s = n(vec2(v.x * 26., v.y * 4. + t * 3.)) * .7 + n(vec2(v.x * 60., v.y * 9. + t * 5.)) * .3; float edge = smoothstep(0., .15, v.x) * smoothstep(1., .85, v.x); gl_FragColor = vec4(mix(a, b, smoothstep(.45, .8, s)), edge * smoothstep(0., .35, v.y) * (.55 + s * .45));'
        : 'vec2 p = v - .5; float r = length(p) * 2., an = atan(p.y, p.x); float s = n(vec2(an * 3. + r * 6. - t * 1.6, r * 5. - t)); float ring = smoothstep(1., .82, r); vec3 c = mix(a, b, s * s) * (.45 + s * s + smoothstep(.7, .95, r)); gl_FragColor = vec4(c, ring * (.82 + .15 * s));'}
        #include <colorspace_fragment>
      }` })
}

const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'
const NOISE = 'float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + 1.), f.x), f.y); }'
const glowing = (uniforms, fragmentShader, vertexShader = VS) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms, vertexShader, fragmentShader })

/** Streams of energy climbing a tube. */
function rising(time, color) {
  return glowing({ t: time, c: { value: new THREE.Color(color) } }, `uniform float t; uniform vec3 c; varying vec2 v; ${NOISE}
    void main(){ float s = n(vec2(v.x * 40., v.y * 3. - t * 2.4)) * n(vec2(v.x * 17. + 5., v.y * 6. - t * 3.7));
      float a = (smoothstep(.22, .7, s) * 1.3 + .12) * pow(1. - v.y, 1.7);
      gl_FragColor = vec4(c * a, 1.);
      #include <colorspace_fragment>
    }`)
}

/** A Celestra banner: cloth that waves, a torn hem, gold trim and a sigil of light. */
function banner(time) {
  const g = new THREE.PlaneGeometry(0.72, 1.45, 12, 24); g.translate(0, -0.725, 0)
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time },
    vertexShader: 'uniform float t; varying vec2 v; varying float fold; void main(){ v = uv; vec3 p = position; float k = 1. - uv.y; vec4 w = modelMatrix * vec4(p, 1.); float ph = uv.y * 7. + uv.x * 4. - t * 4.2 + w.x; p.z += sin(ph) * .16 * k; p.x += sin(t * 1.9 + uv.y * 3. + w.x) * .07 * k; fold = cos(ph) * k; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: `uniform float t; varying vec2 v; varying float fold; ${NOISE}
      void main(){ if (v.y < .13 * abs(fract(v.x * 3.) - .5) * 2. + n(v * 30.) * .06) discard;
        vec3 col = mix(vec3(.035, .012, .10), vec3(.16, .05, .34), v.y) * (.8 + n(v * vec2(60., 120.)) * .4);
        float trim = step(abs(v.x - .5), .45) - step(abs(v.x - .5), .39); col = mix(col, vec3(.55, .36, .10), trim);
        vec2 p = (v - vec2(.5, .62)) * vec2(1., 2.); float r = length(p), an = atan(p.y, p.x);
        float sig = smoothstep(.035, .0, abs(r - .27)) + smoothstep(.04, .0, abs(abs(p.x) + abs(p.y) * .55 - .14)) + smoothstep(.03, .0, abs(r - .34)) * step(.2, sin(an * 8. + t * 2.));
        col *= 1. + fold * .8;
        col += vec3(.35, .8, 1.) * sig * (.7 + .5 * sin(t * 2.6 - v.y * 6.));
        col += vec3(.45, .15, .9) * pow(.5 + .5 * sin(v.y * 9. + t * 3.), 12.) * .6;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }` }))
}

/** Everything that keeps moving over the ground: sparks from the cracks, a turning rune ring, crackling arcs. */
function alive(S, time, moving, veins) {
  // sparks spouting from the veins
  { const n = 1800, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = new Float32Array(n), c = new THREE.Color()
    for (let i = 0; i < n; i++) { const [x, z, hue] = veins[Math.floor(rnd() * veins.length)]; pos.set([x + rnd(-0.05, 0.05), 0.06, z + rnd(-0.05, 0.05)], i * 3); c.set(hue).toArray(col, i * 3); seed[i] = rnd() }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('hue', new THREE.BufferAttribute(col, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1))
    const pts = new THREE.Points(g, glowing({ t: time }, 'varying vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * 2.2 + vec3(.35) * (1. - d), max(0., 1. - d) * a);\n#include <colorspace_fragment>\n}',
      'uniform float t; attribute vec3 hue; attribute float seed; varying vec3 c; varying float a; void main(){ float life = fract(t * (.35 + seed * .7) + seed * 7.); vec3 p = position; p.y += life * (.5 + seed * 1.6); p.x += sin(t * 3. + seed * 40.) * .14 * life; p.z += cos(t * 2.4 + seed * 60.) * .14 * life; vec4 mv = modelViewMatrix * vec4(p, 1.); c = hue; a = smoothstep(0., .1, life) * (1. - life); gl_PointSize = (1. - life * .6) * (90. + seed * 80.) / -mv.z; gl_Position = projectionMatrix * mv; }'))
    pts.frustumCulled = false; S.add(pts) }
  // the great spell circle over the plaza
  { const big = magic(time, 0x8f55ff, 10.6 * PL, 0.08, 0.5); big.position.y = 0.17; S.add(big) }
  // arcs crackling around the four obelisks: a new jagged path many times a second
  for (const [k, a] of [0.72, 2.3, -2.3, -0.72].entries()) {
    const x = Math.sin(a) * 5.9 * PL, z = Math.cos(a) * 5.9 * PL, bolts = 3, parts = 9, p = new Float32Array(bolts * parts * 18), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: k % 2 ? 0x8fe8ff : 0xd79bff, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); mesh.frustumCulled = false; S.add(mesh)
    let last = -1
    moving.push((t) => { const beat = Math.floor(t * 14) + k * 5; if (beat === last) return; last = beat
      let o = 0; for (let b = 0; b < bolts; b++) { let from = [x, 2.5, z]; const an = rnd(0, TAU), end = [x + Math.cos(an) * rnd(0.5, 1.2), 0.1, z + Math.sin(an) * rnd(0.5, 1.2)]
        for (let i = 1; i <= parts; i++) { const f = i / parts, j = i === parts ? 0 : 0.17, to = [x + (end[0] - x) * f + rnd(-j, j), 2.5 + (end[1] - 2.5) * f + rnd(-j, j), z + (end[2] - z) * f + rnd(-j, j)], w = 0.022 * (1 - f * 0.6)
          for (const v of [[from, -1], [from, 1], [to, 1], [from, -1], [to, 1], [to, -1]]) { p[o++] = v[0][0] + v[1] * w; p[o++] = v[0][1]; p[o++] = v[0][2] }
          from = to } }
      g.attributes.position.needsUpdate = true; mesh.visible = rnd() > 0.25 }) }
}

let circleMap
/** A spell circle from the user's VFX library: it turns, a wave of light runs out through its lines. */
export function magic(time, color, size, speed = 0.2, power = 1) {
  if (!circleMap) { circleMap = new THREE.TextureLoader().load(new URL('assets/magic-ring.webp', import.meta.url).href); circleMap.anisotropy = 8 }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), glowing({ t: time, map: { value: circleMap }, c: { value: new THREE.Color(color) }, s: { value: speed }, k: { value: power } },
    `uniform float t, s, k; uniform sampler2D map; uniform vec3 c; varying vec2 v; ${NOISE}
      void main(){ vec2 p = v - .5; float r = length(p) * 2., a = t * s * (r < .56 ? -1.6 : 1.); if (r > 1.) discard;   // the heart turns against the rim
        vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * p + .5; float ink = texture2D(map, q).r; ink = pow(ink, 1.7);
        float run = pow(.5 + .5 * sin(r * 11. - t * 3.2), 6.); float shimmer = .75 + .5 * n(q * 14. + t * .9);
        vec3 col = c * ink * (.75 + run * 1.8) * shimmer + vec3(1.) * pow(ink, 3.) * run * .7 + c * .07 * smoothstep(1., .2, r);
        gl_FragColor = vec4(col * k, 1.);
        #include <colorspace_fragment>
      }`))
  m.rotation.x = -Math.PI / 2; return m
}

/** Living water: rippled, deeper toward the middle, mirroring the galaxy, foam at the banks. kind 0 = pool, 1 = stream, 2 = fall. */
function waters(time, sky, kind) {
  if (!circleMap) { circleMap = new THREE.TextureLoader().load(new URL('assets/magic-ring.webp', import.meta.url).href); circleMap.anisotropy = 8 }
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: { KIND: kind }, uniforms: { t: time, env: { value: sky }, seal: { value: circleMap } },
    vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v = uv; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float t; uniform samplerCube env; uniform sampler2D seal; varying vec2 v; varying vec3 w; ${NOISE}
      float wave(vec2 p){ return n(p * 1.3 + vec2(t * .45, t * .25)) * .65 + n(p * 2.9 - vec2(t * .6, -t * .2)) * .28 + n(p * 6.5 + vec2(-t, t * .9)) * .07; }
      void main(){
      #if KIND == 2
        float across = v.x + (n(vec2(v.y * 9. + t * 2., 3.)) - .5) * .12;
        float s = n(vec2(across * 22., v.y * 3. + t * 2.6)) * .6 + n(vec2(across * 55., v.y * 7. + t * 4.6)) * .4;
        float strand = smoothstep(.42, .75, s), lip = smoothstep(.86, 1., v.y);
        float edge = smoothstep(.0, .22, across) * smoothstep(1., .78, across);
        vec3 c = mix(vec3(.02, .12, .28), vec3(.25, .65, .85), strand) + vec3(.9) * (smoothstep(.68, .86, s) + lip * n(vec2(v.x * 30., t * 5.)));
        gl_FragColor = vec4(c, edge * smoothstep(0., .55, v.y) * (.3 + strand * .65 + lip * .5));
      #else
        #if KIND == 0
          vec2 q = (v - .5) * 2.; float r = length(q) + (n(q * 3.2 + 7.) - .5) * .22; vec2 p = w.xz;
        #else
          float r = abs(v.x - .5) * 2. + (n(vec2(v.y * 7., v.x * 3.)) - .5) * .35; vec2 p = vec2(v.x * 1.9, v.y * 2.6 + t * .9);
        #endif
        if (r > 1.) discard;
        float e = .06, h0 = wave(p); vec3 N = normalize(vec3((h0 - wave(p + vec2(e, 0.))) * 1.1, 1., (h0 - wave(p + vec2(0., e))) * 1.1));
        vec3 V = normalize(cameraPosition - w), R = reflect(-V, N); float fr = .12 + .88 * pow(1. - max(0., dot(N, V)), 3.);
        float deep = smoothstep(.95, .25, r);
        vec3 c = mix(vec3(.03, .2, .24), vec3(.006, .022, .075), deep);
        vec2 bed = p + N.xz * .35;                                                  // the floor, bent by the ripples
        float net = pow(1. - abs(n(bed * 3.1 + t * .35) - n(bed * 3.1 - t * .28 + 9.)), 9.);
        c += vec3(.015, .17, .24) * net * (1. - deep * .7);
        #if KIND == 0
          float a = t * .12; vec2 sp = mat2(cos(a), sin(a), -sin(a), cos(a)) * (v - .5 + N.xz * .03) * 1.5 + .5;
          if (sp.x > 0. && sp.x < 1. && sp.y > 0. && sp.y < 1.) c += vec3(.12, .5, .75) * pow(texture2D(seal, sp).r, 1.8) * (.55 + .25 * sin(t * 1.7));
          for (int i = 0; i < 3; i++) { float k = float(i), age = fract(t * .33 + k * .37), id = floor(t * .33 + k * .37);
            vec2 at = vec2(h(vec2(id, k)), h(vec2(k + 4., id))) - .5; float d = length(q - at * 1.1);
            c += vec3(.35, .75, .9) * smoothstep(.035, 0., abs(d - age * .55)) * (1. - age) * .6; }
        #endif
        c = mix(c, textureCube(env, R).rgb, fr * .3);
        c += vec3(.75, .85, 1.) * pow(max(0., dot(R, normalize(vec3(-.25, .7, -.65)))), 900.) * .5;
        c += vec3(1.) * smoothstep(.78, .92, n(p * 13. + t * 1.4) * n(p * 9. - t)) * .5;
        float foam = smoothstep(.87, .99, r + (n(p * 9. + vec2(t * .8, -t * .5)) - .5) * .34);
        c = mix(c, vec3(.28, .6, .72), foam * (.15 + .55 * n(p * 14. - t)));
        #if KIND == 1
          float rush = smoothstep(.55, .0, v.y);                                    // white water toward the lip
          c = mix(c, vec3(.5, .8, .95), rush * smoothstep(.4, .75, n(vec2(v.x * 26., v.y * 9. + t * 5.))) * .9);
          gl_FragColor = vec4(c, smoothstep(1., .45, r) * smoothstep(1., .75, v.y) * .95);
        #else
          gl_FragColor = vec4(c, smoothstep(1., .93, r) * (.93));
        #endif
      #endif
        #include <colorspace_fragment>
      }` })
}

/** A plan of everything that stands between ankle and head height, seen from straight above. */
function solidMap(R, S) {
  const N = 1024, W = 36 * K, cam = new THREE.OrthographicCamera(-W / 2, W / 2, W / 2, -W / 2, 0, 1.2); cam.position.set(0, 1.55, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0)   // from 1.55 m down to 0.35 m
  const hidden = [], see = (o) => o.isMesh && !o.isInstancedMesh && !o.material.transparent && !o.material.isShaderMaterial
  S.traverse((o) => { if (o.visible && (o.isPoints || o.isSprite || o.isLine || (o.isMesh && !see(o)))) { o.visible = false; hidden.push(o) } })
  const keep = [S.background, S.overrideMaterial, R.getClearColor(new THREE.Color()), R.getClearAlpha()], plan = new THREE.WebGLRenderTarget(N, N)
  S.background = null; S.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false })
  R.setClearColor(0x000000, 1); R.setRenderTarget(plan); R.clear(); R.render(S, cam)
  const px = new Uint8Array(N * N * 4); R.readRenderTargetPixels(plan, 0, 0, N, N, px)
  R.setRenderTarget(null); [S.background, S.overrideMaterial] = keep; R.setClearColor(keep[2], keep[3]); plan.dispose(); for (const o of hidden) o.visible = true
  const at = (x, z) => { const i = Math.floor((x / W + 0.5) * N), j = Math.floor((0.5 - z / W) * N); return i >= 0 && j >= 0 && i < N && j < N && px[(j * N + i) * 4] > 127 }
  const around = [[0, 0], ...[...Array(8)].map((_, i) => [Math.sin(i / 8 * TAU) * 0.24, Math.cos(i / 8 * TAU) * 0.24])]      // the hero's own width
  return (x, z) => around.some(([dx, dz]) => at(x + dx, z + dz))
}

/** A holographic sign: glyphs that float, scan and flicker. */
export function holo(time, text, color, w, h) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#fff'; x.shadowBlur = 14; x.font = '82px serif'
  ;[...text].forEach((ch, i) => x.fillText(ch, 64, 70 + i * 123))
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: time, map: { value: new THREE.CanvasTexture(c) }, c: { value: new THREE.Color(color) }, s: { value: rnd(0, 9) } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float t, s; uniform vec3 c; uniform sampler2D map; varying vec2 v; void main(){ float a = texture2D(map, v).a; float scan = .75 + .25 * sin(v.y * 140. - t * 6.); float beat = .8 + .2 * sin(t * 2.3 + s + v.y * 5.) - step(.985, fract(sin(floor(t * 12.) + s) * 437.)) * .5; gl_FragColor = vec4(c * 1.6, a * scan * beat);\n#include <colorspace_fragment>\n}' })
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
}

// ---------------------------------------------------------------- the isle
export function buildWorld(S) {
  const time = { value: 0 }, moving = [], batches = new Map()
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, flatShading: true, ...o })
  const M = { rock: mat(THEME.rock), rockDark: mat(THEME.rockDark), white: mat(THEME.white, { roughness: 0.6 }), trim: mat(THEME.trim), gold: mat(THEME.gold, { metalness: 0.7, roughness: 0.35 }),
    crystal: mat(THEME.crystal, { emissive: THEME.crystal, emissiveIntensity: 0.55, roughness: 0.2 }), cyan: mat(0x6fe3ff, { emissive: 0x3fc8ff, emissiveIntensity: 0.9 }), trunk: mat(0x4a3556), banner: mat(0x6a2fa8, { side: THREE.DoubleSide }),
    leaf0: mat(THEME.leaf[0]), leaf1: mat(THEME.leaf[1]), leaf2: mat(THEME.leaf[2]), bush: mat(0x23565a), solid: mat(0x241c3d) }
  const tile = stoneTile()
  stony(M.rock, tile, 0.75, 0x1f4548); M.rock.flatShading = false; stony(M.rockDark, tile, 0.16); stony(M.trim, tile, 0.8)
  /** Static piece: placed now, merged per material at the end (one draw call each). */
  const put = (material, geo, [x, y, z], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)))
    if (!batches.has(material)) batches.set(material, []); batches.get(material).push(g)
  }
  // a boulder with broken faces, not a plain solid
  function lumpy() { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3()
    const bumps = [...Array(14)].map(() => [new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), rnd(2.5, 7), rnd(-0.22, 0.22)])
    const cuts = [...Array(11)].map(() => [new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), rnd(0.62, 0.9)])
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let f = 1; for (const [d, sharp, amp] of bumps) f += amp * Math.pow(Math.max(0, v.dot(d)), sharp); f += 0.045 * Math.sin(v.x * 9 + v.y * 4) * Math.sin(v.y * 8 - v.z * 5) * Math.sin(v.z * 10 + v.x * 3); v.multiplyScalar(f); for (const [d, at] of cuts) { const over = v.dot(d) - at; if (over > 0) v.addScaledVector(d, -over * 0.92) } p.setXYZ(i, v.x, v.y, v.z) }
    g.deleteAttribute('normal'); g.deleteAttribute('uv'); return toCreasedNormals(g, 0.5) }
  const iron = ironwork(), metal = (color, rough) => new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: rough, envMapIntensity: 3.2 })
  const steel = metal(0x6a5c9a, 0.34), gold = metal(0xd9b46a, 0.26)
  const G = { box: new THREE.BoxGeometry(1, 1, 1), rock: lumpy(), leaf: new THREE.IcosahedronGeometry(1, 0), shard: new THREE.OctahedronGeometry(1, 0) }
  const cyl = (rt, rb, h, n = 8) => new THREE.CylinderGeometry(rt, rb, h, n)

  // ground top
  const tex = paint(), shape = new THREE.Shape(), N = 140
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, r = radius(a); shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, -Math.cos(a) * r) }
  const top = new THREE.ShapeGeometry(shape); { const p = top.attributes.position, uv = top.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SIZE + 0.5, p.getY(i) / SIZE + 0.5) }
  const groundMat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, emissive: 0xffffff, emissiveMap: tex.glow, roughness: 0.86, metalness: 0.08, transparent: true, envMapIntensity: 0.5 })
  const ground = new THREE.Mesh(top, groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.renderOrder = -1; S.add(ground)
  // the energy travels: pulses run out from the middle through every vein, with a nervous flicker
  groundMat.onBeforeCompile = (sh) => { sh.uniforms.uT = time
    sh.vertexShader = 'varying vec3 vG;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvG = (modelMatrix * vec4(transformed, 1.)).xyz;')
    sh.fragmentShader = 'uniform float uT; varying vec3 vG;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float rr = length(vG.xz);
      float run = pow(.5 + .5 * sin(rr * 2.3 - uT * 4.5 + sin(vG.x * 1.7) + sin(vG.z * 2.1)), 7.);
      float spit = step(.93, fract(sin(dot(floor(vG.xz * 5.) + floor(uT * 11.), vec2(12.9898, 78.233))) * 43758.5453));
      totalEmissiveRadiance *= .22 + run * 3.4 + spit * 2.2;
      // no cliff: toward the edge the ground breaks into drifting light and leaves open space
      float an = atan(vG.x, vG.z);
      float edge = float(${K}) * (15.2 + sin(an * 3. + 1.3) * .9 + sin(an * 7.) * .45 + sin(an * 13. + 2.) * .2);
      vec2 eq = vG.xz * .55; vec2 ei = floor(eq), ef = fract(eq); ef = ef * ef * (3. - 2. * ef);
      #define H2(c) fract(sin(dot(c, vec2(41.3, 289.1))) * 43758.5453)
      float frag = mix(mix(H2(ei), H2(ei + vec2(1., 0.)), ef.x), mix(H2(ei + vec2(0., 1.)), H2(ei + 1.), ef.x), ef.y);
      vec2 fq = vG.xz * 2.3; vec2 fi = floor(fq), ff = fract(fq);
      frag += (mix(mix(H2(fi), H2(fi + vec2(1., 0.)), ff.x), mix(H2(fi + vec2(0., 1.)), H2(fi + 1.), ff.x), ff.y) - .5) * .5;
      float qq = length(vG.xz) / edge + (frag - .5) * .08;
      diffuseColor.a = 1. - smoothstep(.945, .99, qq);
      diffuseColor.rgb *= 1. - .85 * smoothstep(.8, .97, qq);                                   // the ground darkens into the void
      totalEmissiveRadiance *= 1. - smoothstep(.8, .92, qq);
      totalEmissiveRadiance += vec3(.12, .02, .42) * smoothstep(.935, .955, qq) * (1. - smoothstep(.955, .98, qq)) * (.8 + .6 * sin(uT * 2. + an * 9.));`) }
  alive(S, time, moving, tex.veins)

  // flagstones of the roads and the broken rim of the plaza
  { const slabs = [mat(0x6a6488), mat(0x57516f), mat(0x78739a)].map((m) => stony(m, tile, 0.9, 0x2a4f52))
    const flag = (x, z, r, top) => { if (inPool(x, z) < 1.04 || Math.hypot(x, z) > radius(Math.atan2(x, z)) * 0.9) return; const n = Math.floor(rnd(5, 8)), sh = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i + rnd(-0.3, 0.3)) / n * TAU, q = r * rnd(0.7, 1.2); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) }
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.028, bevelThickness: 0.028, bevelSegments: 1 }); g.rotateX(-Math.PI / 2)
      put(slabs[Math.floor(rnd(0, 3))], g, [x, top - 0.108 + rnd(-0.012, 0.012), z], [rnd(-0.025, 0.025), rnd(0, 6), rnd(-0.025, 0.025)]) }
    for (const [x1, z1] of ROADS) { const len = Math.hypot(x1, z1); for (let d = 5.5 * PL; d < len; d += 0.56) for (let t = -1; t <= 1; t++) { if (rnd() < (t ? 0.2 : 0.05)) continue; const [x, z] = along(x1, z1, d + rnd(-0.14, 0.14), t * 0.62 + rnd(-0.12, 0.12)); flag(x, z, rnd(0.23, 0.38), 0.045) }
      for (let i = 0; i < 45; i++) { const [x, z] = along(x1, z1, rnd(5.5 * PL, len), (rnd() < 0.5 ? -1 : 1) * rnd(1.05, 1.7)); flag(x, z, rnd(0.07, 0.17), 0.04) } }
    for (const [r, size, skip, top] of [[4.95 * PL, 0.34, 0.12, 0.07], [5.5 * PL, 0.28, 0.3, 0.05], [6.0 * PL, 0.17, 0.62, 0.04]]) { const n = Math.round(TAU * r / (size * 1.75)); for (let i = 0; i < n; i++) { if (rnd() < skip) continue; const a = i / n * TAU + rnd(-0.03, 0.03), q = r + rnd(-0.2, 0.2); flag(Math.cos(a) * q, Math.sin(a) * q, size * rnd(0.65, 1.25), top) } }
    for (let i = 0; i < 260; i++) { const a = rnd(0, TAU), r = rnd(10.5, 25), x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > -19) flag(x, z, rnd(0.09, 0.3), 0.035) } }

  // bushes and grass tufts
  const wet = (x, z) => inPool(x, z) < 1.1 || (x < POOL.x && Math.abs(z - x * POOL.z / POOL.x) < 1.9)
  const onRoad = (x, z) => ROADS.some(([x1, z1]) => { const len = Math.hypot(x1, z1); for (let d = 7; d < len + 1.5; d += 0.4) { const [px, pz] = along(x1, z1, d, 0); if (Math.hypot(x - px, z - pz) < 1.5) return true } return false })
  const free = (x, z) => !wet(x, z) && !onRoad(x, z) && Math.hypot(x, z) > 5.6 * PL && Math.hypot(x, z) < radius(Math.atan2(x, z)) * 0.87
  { const blade = new THREE.ConeGeometry(0.022, 0.32, 3, 3); blade.translate(0, 0.16, 0)
    const tuft = mergeGeometries([...Array(11)].map((_, i) => { const b = blade.clone(); b.scale(1, rnd(0.6, 1.25), 1); b.rotateZ(rnd(-0.6, 0.6)); b.rotateY(i * 0.6); b.translate(rnd(-0.17, 0.17), 0, rnd(-0.17, 0.17)); return b }))
    { const p = tuft.attributes.position, c = new Float32Array(p.count * 3), low = new THREE.Color(0x16363c), high = new THREE.Color(0x6fb8a4), t = new THREE.Color(); for (let i = 0; i < p.count; i++) t.lerpColors(low, high, Math.min(1, p.getY(i) / 0.32)).toArray(c, i * 3); tuft.setAttribute('color', new THREE.BufferAttribute(c, 3)) }
    const grass = mat(0xffffff, { vertexColors: true, flatShading: false })
    grass.onBeforeCompile = (sh) => { sh.uniforms.uT = time; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5; transformed.x += sin(uT * 1.8 + ph) * transformed.y * transformed.y * .7;') }
    const inst = new THREE.InstancedMesh(tuft, grass, 2400), o = new THREE.Object3D(); let k = 0
    for (let i = 0; i < 20000 && k < 2400; i++) { const a = rnd(0, TAU), r = Math.sqrt(rnd()) * (radius(a) - 1), x = Math.sin(a) * r, z = Math.cos(a) * r; if (!free(x, z)) continue; o.position.set(x, 0, z); o.rotation.y = rnd(0, 6); o.scale.setScalar(rnd(0.55, 1.3)); o.updateMatrix(); inst.setMatrixAt(k++, o.matrix) } inst.count = k; inst.receiveShadow = true; S.add(inst)
    const petal = new THREE.OctahedronGeometry(0.045); petal.scale(1, 0.55, 1)
    for (const color of [0xff8ad8, 0x7ae8ff, 0xd9b0ff]) { const f = new THREE.InstancedMesh(petal, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8 }), 280); let n = 0
      for (let c = 0; c < 900 && n < 280; c++) { const a = rnd(0, TAU), r = rnd(10, 25), x = Math.sin(a) * r, z = Math.cos(a) * r; if (!free(x, z)) continue; for (let j = 0; j < 6 && n < 280; j++) { o.position.set(x + rnd(-0.3, 0.3), rnd(0.07, 0.2), z + rnd(-0.3, 0.3)); o.rotation.y = rnd(0, 6); o.scale.setScalar(rnd(0.6, 1.3)); o.updateMatrix(); f.setMatrixAt(n++, o.matrix) } } f.count = n; S.add(f) } }
  for (let i = 0, k = 0; i < 900 && k < 60; i++) { const a = rnd(0, TAU), r = rnd(11, 24), x = Math.sin(a) * r, z = Math.cos(a) * r; if (!free(x, z) || z < -18) continue; k++; const s = rnd(0.2, 0.42); put(M.rock, G.rock, [x, s * 0.3, z], [rnd(0, 3), rnd(0, 3), 0], [s, s * 0.7, s]) }

  // banners
  const yard = sweep([[-0.54, 0.12, 0], [-0.44, -0.02, 0], [-0.22, 0, 0], [0, 0.02, 0], [0.22, 0, 0], [0.44, -0.02, 0], [0.54, 0.12, 0]], 0.028, 0.028, 40)
  for (const [x, z] of [[-3.4, -10.8], [3.4, -10.8], [-3, 14.5], [3, 14.5]]) { put(steel, iron.dark, [x, 0, z], [0, 0, 0], [1, 1.55, 1]); put(gold, iron.gilt, [x, 0, z], [0, 0, 0], [1, 1.55, 1]); put(gold, yard, [x, 2.4, z + 0.22]); put(gold, G.box, [x, 2.4, z + 0.11], [0, 0, 0], [0.05, 0.05, 0.24]); { const cloth = banner(time); cloth.position.set(x, 2.36, z + 0.23); S.add(cloth) } put(M.crystal, G.shard, [x, 2.65, z], [0, 0, 0], [0.09, 0.18, 0.09]) }

  // spring in the west: pool, stream, and the fall off the edge into space
  { const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 72), waters(time, S.background, 0)); pool.rotation.x = -Math.PI / 2; pool.position.set(POOL.x, 0.06, POOL.z); pool.scale.set(POOL.rx * 1.08, POOL.rz * 1.08, 1); S.add(pool)
    const a = Math.atan2(POOL.x, POOL.z), lip = radius(a) * 0.93, start = Math.hypot(POOL.x, POOL.z) + 3.2, out = [Math.sin(a), Math.cos(a)], side = [Math.cos(a), -Math.sin(a)]
    for (let i = 0; i < 28; i++) { const t = i / 28 * TAU, x = POOL.x + Math.cos(t) * POOL.rx * 1.03, z = POOL.z + Math.sin(t) * POOL.rz * 1.03; if (Math.cos(Math.atan2(x - POOL.x, z - POOL.z) - a) > 0.72) continue; const s = rnd(0.25, 0.55); put(M.rock, G.rock, [x, s * 0.25, z], [rnd(0, 3), rnd(0, 3), 0], [s, s * 0.65, s]) }
    const wide = 4.2, run = lip - start, river = new THREE.Mesh(new THREE.PlaneGeometry(wide, run), waters(time, S.background, 1)); river.rotation.set(-Math.PI / 2, 0, a); river.position.set(out[0] * (start + run / 2), 0.05, out[1] * (start + run / 2)); S.add(river)
    // the fall: the sheet rolls over the lip in a curve; three of them, one before the other, give it a body
    for (const [w, push, drop] of [[wide, 0, 20], [wide * 0.72, 0.45, 17], [wide * 0.45, 0.85, 12]]) {
      const g = new THREE.PlaneGeometry(w, 1, 14, 48), p = g.attributes.position, uv = g.attributes.uv
      for (let i = 0; i < p.count; i++) { const f = 1 - uv.getY(i), down = f * f * drop, o = push * Math.min(1, f * 6) + 2.6 * (1 - Math.exp(-f * 7)), x = p.getX(i) * (1 + f * 0.45)
        p.setXYZ(i, out[0] * (lip + o) + side[0] * x, 0.05 - down, out[1] * (lip + o) + side[1] * x) }
      const m = new THREE.Mesh(g, waters(time, S.background, 2)); m.frustumCulled = false; S.add(m) }
    // spray: foam thrown off the lip, falling and spreading
    { const n = 500, pos = new Float32Array(n * 3), seed = new Float32Array(n * 2); for (let i = 0; i < n; i++) seed.set([rnd(), rnd(-1, 1)], i * 2)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 2))
      const spray = new THREE.Points(g, glowing({ t: time, lip: { value: new THREE.Vector3(out[0] * lip, 0, out[1] * lip) }, fwd: { value: new THREE.Vector3(out[0], 0, out[1]) }, acr: { value: new THREE.Vector3(side[0], 0, side[1]) } },
        'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.65, .9, 1.), max(0., 1. - d) * a);\n#include <colorspace_fragment>\n}',
        'uniform float t; uniform vec3 lip, fwd, acr; attribute vec2 seed; varying float a; void main(){ float f = fract(t * (.22 + seed.x * .3) + seed.x * 9.); vec3 p = lip + fwd * (.3 + f * (2.4 + seed.x * 2.2)) + acr * seed.y * (2.1 + f * 1.8); p.y = .35 * sin(min(f * 5., 3.14)) - f * f * (6. + seed.x * 14.); vec4 mv = modelViewMatrix * vec4(p, 1.); a = (1. - f) * .8; gl_PointSize = (40. + seed.x * 150. * f + 20.) / -mv.z * 4.; gl_Position = projectionMatrix * mv; }'))
      spray.frustumCulled = false; S.add(spray) }
    for (let k = 0; k < 18; k++) { const puff = halo(0x9fe8ff, 1, 0.16), off = rnd(-2.2, 2.2), sp = rnd(0.12, 0.3), ph = rnd(0, 1); S.add(puff)
      moving.push((t) => { const f = (t * sp + ph) % 1; puff.position.set(out[0] * (lip + 1 + f * 2.5) + side[0] * off, -0.4 - f * 9, out[1] * (lip + 1 + f * 2.5) + side[1] * off); puff.scale.setScalar(1.2 + f * 4); puff.material.opacity = 0.2 * (1 - f) }) }
  }

  // great rune crystals circling the isle
  { const texts = ['ᚨᛉᛟᛞ', 'ᛊᛚᛇᚱ', 'ᛗᚦᛒᛈ', 'ᛏᛖᚺᚾ', 'ᚠᚹᛜᛃ']
    const body = prism(0.62, 3.4, 1.5, 1.1), skin = crystalGlass(time, 0x2a0b66, 0xb45cff, 0x4fd8ff)
    ;[[-34, 1, -14], [34, 2, -16], [-37, -3, 14], [37, -2.5, 12], [-19, 4, -35], [19, 4.5, -35], [0, 9, -46]].forEach(([x, y, z], i) => {
      const g = new THREE.Group(), core = new THREE.Group(), main = new THREE.Mesh(body, skin); core.add(main)
      for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + rnd(-0.3, 0.3), c = new THREE.Mesh(body, skin), sz = rnd(0.26, 0.55); c.scale.set(sz, sz * rnd(0.8, 1.25), sz); c.position.set(Math.sin(a) * 0.55, rnd(-1.7, -0.5), Math.cos(a) * 0.55); c.rotation.set(Math.cos(a) * rnd(0.3, 0.75), rnd(0, 3), -Math.sin(a) * rnd(0.3, 0.75)); core.add(c) }
      const shards = new THREE.Group(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, c = new THREE.Mesh(body, skin); c.scale.setScalar(rnd(0.07, 0.17)); c.position.set(Math.sin(a) * rnd(1.4, 2), rnd(-1.6, 1.6), Math.cos(a) * rnd(1.4, 2)); c.rotation.set(rnd(-0.6, 0.6), rnd(0, 3), rnd(-0.6, 0.6)); shards.add(c) }
      const low = magic(time, 0x8f55ff, 6.4, 0.16, 0.95), high = magic(time, 0x4fd8ff, 3.2, -0.3, 0.8); low.position.y = -2.6; high.position.y = 2.2; g.add(low, high)
      const sign = holo(time, texts[i % 5], '#e8b0ff', 0.62, 2.5); sign.position.z = 0.9; const gl = halo(0x9a50ff, 8, 0.38)
      g.add(gl, core, shards, sign); g.position.set(x, y, z); g.rotation.y = -x * 0.02; S.add(g)
      moving.push((t) => { g.position.y = y + Math.sin(t * 0.6 + i * 1.7) * 0.45; core.rotation.y = t * 0.16 + i; shards.rotation.y = -t * 0.4 - i }) }) }
  // loose stones drifting under the rim
  for (let i = 0; i < 46; i++) { const a = rnd(0, TAU), r = radius(a) * rnd(0.98, 1.2), m = new THREE.Mesh(G.rock, M.rock), y = rnd(-7, -0.5); m.scale.setScalar(rnd(0.25, 0.9)); m.rotation.set(rnd(0, 3), rnd(0, 3), 0); S.add(m); moving.push((t) => { m.position.set(Math.sin(a) * r, y + Math.sin(t * 0.5 + i) * 0.35, Math.cos(a) * r) }) }

  // floating motes
  { const n = 650, p = new Float32Array(n * 3), base = [...Array(n)].map(() => [rnd(-26, 26), rnd(0.2, 6), rnd(-26, 26), rnd(0.2, 0.6)]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd9a8ff, size: 0.12, map: glowDot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; S.add(pts)
    moving.push((t) => { base.forEach(([x, y, z, v], i) => { p[i * 3] = x + Math.sin(t * v + i) * 0.5; p[i * 3 + 1] = (y + t * v * 0.35) % 6; p[i * 3 + 2] = z + Math.cos(t * v + i) * 0.5 }); g.attributes.position.needsUpdate = true }) }

  // places the hero can visit
  const spots = [['shop', 'Aether Market', 16.4, 4.5, 0x6fe3ff, 'ᛗᚨ'], ['forge', 'Rune Forge', -16.2, 2, 0xffa85a, 'ᚠᚱ'], ['quest', 'Oracle Missions', 0, -13, 0xffd86a, 'ᛟᚱ'], ['gate', 'War Gate', 0, 19.5, 0xc66bff, 'ᛏᛒ']].map(([id, name, x, z, color, rune], i) => {
    const ring = new THREE.Group(); ring.position.set(x, 0.3, z); S.add(ring)
    const lit = magic(time, color, 2.7, 0.45, 1.2); lit.position.set(x, 0.12, z); S.add(lit)
    { const stuff = new THREE.MeshBasicMaterial({ color }); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, p = new THREE.Mesh(G.shard, stuff); p.scale.set(0.035, rnd(0.08, 0.17), 0.035); p.position.set(Math.cos(a) * 0.85, rnd(-0.12, 0.25), Math.sin(a) * 0.85); ring.add(p) } }
    let sign = null
    { const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.9, 2.6, 32, 1, true), rising(time, color)); pillar.position.set(x, 1.3, z); S.add(pillar) }
    if (id !== 'gate') { sign = holo(time, rune, color, 0.42, 1.68); sign.position.set(x + (id === 'shop' ? 1.2 : id === 'forge' ? -1.2 : 1.45), 2.1, z + 0.5); S.add(sign) }
    moving.push((t) => { ring.rotation.y = t * 0.6 + i; ring.position.y = 0.3 + Math.sin(t * 2.4 + i) * 0.08 })
    return { id, name, x, z }
  })

  for (const [m, list] of batches) { for (const g of list) { g.deleteAttribute('uv'); if (m !== M.rock) g.computeVertexNormals() } const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = mesh.receiveShadow = true; S.add(mesh) }

  /** Where the hero may stand: on the isle, out of the water, and clear of every solid thing that can be seen.
   *  The solid things are not listed by hand: seal() draws them from above, so a model that moves takes its wall along. */
  let solid = () => false
  const walk = (x, z) => Math.hypot(x, z) < radius(Math.atan2(x, z)) * 0.88 && inPool(x, z) > 1 && !(x < POOL.x && Math.abs(z - x * POOL.z / POOL.x) < 1.9) && !solid(x, z)
  const seal = (R) => { solid = solidMap(R, S) }
  // lamp posts along the roads, each with a pool of light, and search beams into the sky
  { const gem = prism(0.085, 0.16, 0.15, 0.15), glass = crystalGlass(time, 0x1a4a8a, 0x6fe8ff, 0xe8fbff)
    for (const [i, [x, z]] of ROADS.flatMap(([x1, z1]) => [10.5, 15.5].filter((d) => d < Math.hypot(x1, z1) - 1.5).flatMap((d) => [-1.9, 1.9].map((o) => along(x1, z1, d, o)))).entries()) {
      for (const [geo, m] of [[iron.dark, steel], [iron.gilt, gold], [iron.crown, gold]]) { const p = new THREE.Mesh(geo, m); p.position.set(x, 0, z); p.rotation.y = i; p.castShadow = true; S.add(p) }
      const stone = new THREE.Mesh(gem, glass), glow = halo(0x6fd8ff, 1.3, 0.6), ring = magic(time, 0x6fd8ff, 0.95, 0.8, 1.1); S.add(stone, glow, ring)
      moving.push((t) => { const y = 1.87 + Math.sin(t * 1.8 + i * 1.3) * 0.05; stone.position.set(x, y, z); stone.rotation.y = t * 1.1 + i; glow.position.copy(stone.position); ring.position.set(x, y - 0.22, z) })
      const pool = magic(time, 0x3a8acc, 2.4, 0.15, 0.55); pool.position.set(x, 0.06, z); S.add(pool) }
    const fade = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float t; varying vec2 v; void main(){ float s = .55 + .25 * sin(v.x * 44. + t * .9) * sin(v.x * 26. - t * .6) + .2 * sin(v.y * 30. - t * 2.2); gl_FragColor = vec4(.42, .3, 1., .075 * s * pow(1. - v.y, 2.) * smoothstep(0., .12, v.y)); }', uniforms: { t: time } })
    const beam = new THREE.CylinderGeometry(2.2, 0.3, 26, 20, 1, true); beam.translate(0, 13, 0)
    ;[[-26, -28], [26, -28], [-33, 4]].forEach(([x, z], i) => { const b = new THREE.Mesh(beam, fade); b.position.set(x, -4, z); S.add(b); moving.push((t) => { b.rotation.set(Math.sin(t * 0.21 + i) * 0.2, 0, Math.sin(t * 0.33 + i * 2) * 0.3) }) }) }

  // Celestra sky ships, far off: a long crystal hull between two energy rings
  { const hull = new THREE.LatheGeometry([[0, -6], [0.7, -3], [1.1, 1], [0.5, 4], [0, 7]].map((p) => new THREE.Vector2(...p)), 8); hull.rotateZ(Math.PI / 2)
    const skin = mat(0x241a44, { emissive: 0x2a1660, emissiveIntensity: 0.6, metalness: 0.5 })
    ;[[-30, 6, -36, 1.3], [26, 10, -46, 1], [4, 15, -60, 1.8]].forEach(([x, y, z, k], i) => { const ship = new THREE.Group(); ship.add(new THREE.Mesh(hull, skin)); for (const [dx, r, v] of [[-2.5, 5, 0.5], [2, 4, -0.7]]) { const t = magic(time, 0x9a70ff, r, v, 1.1); t.position.x = dx; t.rotation.set(0, Math.PI / 2 - 0.5, 0); ship.add(t) } const g = halo(0x6fd8ff, 3, 0.8); g.position.x = -6.4; ship.add(g); ship.scale.setScalar(k); ship.position.set(x, y, z); S.add(ship); moving.push((t) => { ship.position.set(x + Math.sin(t * 0.05 + i) * 6, y + Math.sin(t * 0.3 + i) * 0.4, z) }) }) }

  return { ground, spots, walk, seal, time, moving, update: (t) => { time.value = t; for (const f of moving) f(t) } }
}

/** The galaxy behind the isle: painted once into a cube map, so it can be rich and costs nothing later.
 *  The camera looks north and down, so the spiral, the planet and the brightest clouds sit there. */
export function sky(S, R) {
  const dir = (x, y, z) => new THREE.Vector3(x, y, z).normalize()
  const m = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { core: { value: dir(-0.34, -0.62, -0.7) }, planet: { value: dir(0.43, -0.5, -0.75) } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 core, planet; varying vec3 d;
      float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y), mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+1.), f.x), f.y), f.z); }
      float fbm(vec3 p){ float v = 0., a = .5; for (int i = 0; i < 6; i++) { v += a * n(p); p = p * 2.03 + 1.7; a *= .5; } return v; }
      vec3 stars(vec3 q, float rare, float size){ vec3 c = floor(q); float k = h(c); if (k < rare) return vec3(0.); vec3 o = vec3(h(c + 1.), h(c + 2.), h(c + 3.)) * .5 + .25; float s = smoothstep(size, 0., length(fract(q) - o)); return mix(vec3(.55, .75, 1.), vec3(1., .8, .65), h(c + 7.)) * s * (.35 + 1.6 * (k - rare) / (1. - rare)); }
      void main(){ vec3 v = normalize(d);
        vec3 w = vec3(fbm(v * 2.3), fbm(v * 2.3 + 5.2), fbm(v * 2.3 + 9.7)) - .5;      // warp: clouds curl instead of blotching
        float c1 = fbm(v * 2.6 + w * 3.2), c2 = fbm(v * 4.3 - w * 2.4 + 4.), c3 = fbm(v * 9. + w * 4.);
        vec3 col = vec3(.006, .004, .022);
        col += vec3(.10, .025, .26) * smoothstep(.34, .72, c1);
        col += vec3(.02, .16, .34) * pow(smoothstep(.45, .8, c2), 1.6);
        col += vec3(.55, .07, .42) * pow(smoothstep(.52, .82, c1) * smoothstep(.38, .72, c3), 1.4);
        col += vec3(.1, .55, .7) * pow(max(0., 1. - abs(c2 - .57) * 9.), 3.) * smoothstep(.4, .7, c1) * .5;   // bright filaments
        col *= 1. - .75 * smoothstep(.5, .68, fbm(v * 6.5 + w * 5. + 11.));             // dark dust lanes
        // the spiral galaxy, seen at a tilt
        vec3 ex = normalize(cross(vec3(0., 1., 0.), core)), ey = cross(core, ex);
        vec2 p = vec2(dot(v, ex), dot(v, ey)); p = mat2(.94, -.34, .34, .94) * p; p.y *= 2.3;
        float r = length(p), a = atan(p.y, p.x), near = step(0., dot(v, core));
        float arm = pow(.5 + .5 * cos(2. * a - 15. * r + (c3 - .5) * 3.), 2.2);
        float disc = exp(-r * r * 17.) * near;
        col += disc * arm * mix(vec3(.75, .35, 1.), vec3(.2, .55, 1.), smoothstep(.05, .28, r)) * (.35 + c3 * 1.1) * 1.25;
        col += near * (exp(-r * r * 900.) * vec3(1.5, 1.2, 1.) + exp(-r * r * 130.) * vec3(.75, .38, .6));
        col += stars(v * 95., .985, .11) * 2. * disc * (.4 + arm);
        // star fields: dust of small ones, a few bright
        col += stars(v * 190., .982, .22) * .55 + stars(v * 80., .99, .16) + stars(v * 28., .993, .11) * 1.6;
        // a ringed planet with a lit crescent
        vec3 px = normalize(cross(vec3(0., 1., 0.), planet)), py = cross(planet, px);
        vec2 q = vec2(dot(v, px), dot(v, py)) / .085; float ahead = step(0., dot(v, planet)), rr = length(q);
        vec2 rg = mat2(.93, .37, -.37, .93) * q; float ring = length(rg * vec2(1., 3.4));
        float band = smoothstep(1.35, 1.45, ring) * smoothstep(2.3, 2.15, ring) * (.35 + .65 * n(vec3(ring * 17., 0., 0.))) * ahead;
        float body = smoothstep(1.01, .99, rr) * ahead;
        if (body > 0.) { vec3 nn = vec3(q, sqrt(max(0., 1. - rr * rr))); float lit = max(0., dot(nn, normalize(vec3(-.75, .35, .25))));
          float stripe = fbm(vec3(q.x * .9, q.y * 5. + fbm(vec3(q * 2.5, 1.)) * 1.6, 3.));
          vec3 skin = mix(vec3(.12, .06, .3), vec3(.45, .28, .6), stripe) * (.06 + lit * 1.5);
          col = mix(col, skin, body); }
        col += ahead * vec3(.35, .3, 1.) * exp(-abs(rr - 1.) * 16.) * .45;
        col = mix(col, vec3(.55, .45, .8) * (.5 + .5 * n(vec3(ring * 31., 2., 0.))), band * ((rg.y < 0. || body < .5) ? .75 : 0.));
        gl_FragColor = vec4(col, 1.); }` }))
  const studio = new THREE.Scene(); studio.add(m)
  const cube = new THREE.WebGLCubeRenderTarget(1536, { type: THREE.HalfFloatType })
  new THREE.CubeCamera(0.5, 200, cube).update(R, studio)
  S.background = cube.texture; m.geometry.dispose(); m.material.dispose()

  // near stars that twinkle, below and around the isle
  const N = 700, pos = new Float32Array(N * 3), seed = new Float32Array(N)
  for (let i = 0; i < N; i++) { const a = rnd(0, TAU), y = rnd(-0.92, 0.25), k = Math.sqrt(1 - y * y), r = rnd(70, 130); pos.set([Math.sin(a) * k * r, y * r, Math.cos(a) * k * r], i * 3); seed[i] = rnd() }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1))
  const clock = { value: 0 }
  const tw = new THREE.Points(g, glowing({ t: clock }, 'varying float a, s; void main(){ vec2 p = gl_PointCoord - .5; float core = max(0., 1. - length(p) * 3.2); float cross = max(0., 1. - abs(p.x) * 22.) * (1. - abs(p.y) * 2.) + max(0., 1. - abs(p.y) * 22.) * (1. - abs(p.x) * 2.); gl_FragColor = vec4(mix(vec3(.6, .8, 1.), vec3(1., .75, 1.), s) * (core * 1.6 + cross * step(.86, s)) * a, 1.);\n#include <colorspace_fragment>\n}',
    'uniform float t; attribute float seed; varying float a, s; void main(){ s = seed; a = .3 + .7 * pow(.5 + .5 * sin(t * (1. + seed * 3.) + seed * 50.), 2.); gl_PointSize = seed > .86 ? 16. + seed * 8. : 3. + seed * 4.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'))
  tw.frustumCulled = false; tw.onBeforeRender = () => { clock.value = performance.now() / 1000 }; S.add(tw); return tw
}
