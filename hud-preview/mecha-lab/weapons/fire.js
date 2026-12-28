/* Living fire for a blade, written for this game: flame ribbons that twist round the blade and run up it, short licks that peel off, embers and a soft glow behind.
 * The blade stays visible through the fire. The glow on the steel flows like lava or beats like blood. It runs by itself on every page. One extra draw call. */
import * as THREE from 'three'
import { clock, tick, HASH } from './electric.js'

// from = where the blade leaves the guard, reach = how far the flames pass the tip, gap = how far they stand off the blade, wide = half width of a ribbon (metres), speed = how fast they run up
const KIND = {
  lava: { from: 0.28, reach: 0.2, gap: 0.022, wide: 0.047, speed: 1.0, power: 1.0, hot: 0xffd060, mid: 0xff5a05, deep: 0x8a1000, body: 'float h = crawl * .8 + fine * .35 + .12 * sin(uTime * 1.7 + p.y * 9.); c = mix(vec3(.16, .008, 0.), vec3(1., .12, .005), smoothstep(.25, .5, h)); c = mix(c, vec3(1.25, .5, .04), smoothstep(.48, .7, h)); c = mix(c, vec3(1.5, 1.15, .5), smoothstep(.72, .95, h)); c *= .35 + .75 * lamp;' },
  blood: { from: 0.2, reach: 0.13, gap: 0.018, wide: 0.04, speed: 0.6, power: 1.05, hot: 0xff6a48, mid: 0xd0040a, deep: 0x500004, body: 'float b = fract(uTime * .85), beat = exp(-pow((b - .12) * 13., 2.)) + .6 * exp(-pow((b - .34) * 12., 2.)), run = exp(-pow((fract(uTime * .42 - p.y * .75) - .5) * 5., 2.)); c = mix(vec3(.3, 0., .008), vec3(1.15, .02, .015), smoothstep(.2, .75, crawl + run * .35 + beat * .2)); c += vec3(1., .3, .16) * smoothstep(.62, .95, fine * .55 + run * .5 + beat * .15); c *= lamp * (.7 + .55 * beat + .45 * run);' },
}
const NOISE = `${HASH}
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
`
const BINS = 24, WRAPS = 7, LICKS = 24, EMBERS = 36, STEPS = 40
const VERT = `
attribute vec4 aR; // place along the ribbon 0-1, side -1 / 1, number, kind (0 wrap, 1 lick, 2 ember, 3 glow)
uniform float uTime, uSpeed, uReach, uGap, uWide, uLo, uHi; uniform vec3 uBlade[${BINS}];
varying vec4 vAt; varying float vPower, vHigh, vKind;
${HASH}
vec3 shape(float y){ float t = clamp((y - uLo) / (uHi - uLo), 0., 1.) * ${BINS - 1}.; int i = int(min(t, ${BINS - 2}.)); return mix(uBlade[i], uBlade[i + 1], t - float(i)); }
// a point of fire: y = height along the blade, a = angle round it, r = how far out (1 = just off the steel)
vec3 skin(float y, float a, float r, vec3 up){
  vec3 s = shape(y); float over = max(0., y - uHi), thin = 1. - clamp(over / uReach, 0., 1.);
  float swell = 1. + .18 * lin(y * 8. - uTime * uSpeed * 5., a * 3.);
  vec3 p = vec3(s.x + cos(a) * (s.y * thin + uGap * (.35 + .65 * thin) * swell) * r, y, sin(a) * (s.z * thin + uGap * (.35 + .65 * thin) * swell) * r);
  p.x += lin(y * 6. - uTime * uSpeed * 3.4, 17.) * (.004 + over * .16); p.z += lin(y * 7. - uTime * uSpeed * 3.9, 43.) * (.003 + over * .12);
  return p + (up - vec3(0., 1., 0.)) * over * .75; // past the tip the tongues lean to the sky
}
void main(){
  float t = aR.x, side = aR.y, n = aR.z; vKind = aR.w; vec3 up = normalize(vec3(0., 1., 0.) * mat3(modelMatrix)), p, q; float w, out1 = 0., tall = uHi - uLo, a = 0.;
  float time = uTime * uSpeed;
  if (vKind < .5) { float way = mod(n, 2.) * 2. - 1.; a = n * 6.283 / ${WRAPS}. + way * (t * (7. + h1(n) * 4.) - time * (2.6 + h1(n + 2.)));
    float y = uLo + t * (tall + uReach * (.55 + .45 * h1(n + 5.))), r = 1. + .25 * lin(t * 6. - time * 3., n * 7.);
    p = skin(y, a, r, up); q = skin(y + .012, a + way * .012 * (7. + h1(n) * 4.) / tall, r, up);
    w = uWide * (.55 + .45 * h1(n + 8.)) * pow(clamp(t * 14., 0., 1.), .7) * (1. - smoothstep(.72, 1., t)) * (.85 + .3 * lin(t * 5. - time * 5., n + 30.)); vPower = .8; vAt = vec4(t * 5. - time * 5., side, n, t); vHigh = (y - uLo) / (tall + uReach); }
  else if (vKind < 1.5) { float k = time * (.75 + .5 * h1(n)) + h1(n + 3.), beat = floor(k), life = fract(k), s = n * 13. + beat * 5.7, len = .1 + .12 * h1(s + 1.), way = h1(s + 4.) < .5 ? -1. : 1.;
    float y0 = uLo - .03 + (mod(n, 2.) < .5 ? h1(s + 2.) * .3 : h1(s + 2.) * .9) * tall + life * (.16 + uReach * .6), y = y0 + t * len; a = h1(s + 3.) * 6.283 + way * (t * 2.6 + life * 2.);
    float r = 1. + t * t * .5 + life * .25;
    p = skin(y, a, r, up); q = skin(y + len * .03, a + way * .078, r + .03, up);
    w = uWide * .8 * sin(pow(t, .6) * 3.1416) * (1. - life * .5); vPower = sin(life * 3.1416); vAt = vec4(t * 3. - time * 5., side, n, t); vHigh = (y - uLo) / (tall + uReach); }
  else if (vKind < 2.5) { float k = time * (.45 + .4 * h1(n)) + h1(n + 3.) * 7., beat = floor(k), life = fract(k), s = n * 11. + beat * 3.3;
    vec3 from = skin(mix(uLo, uHi + .05, h1(s + 1.)), h1(s) * 6.283, 1.3, up), sway = vec3(lin(life * 3. + time, n), 0., lin(life * 3. + time, n + 50.)) * .035;
    p = from + up * (life * (.14 + .2 * h1(s + 2.)) + t * .022 * (1. - life)) + sway * life; q = p + up * .01;
    w = .0032 * (1. - life * .6) * sin(clamp(t, .08, .92) * 3.1416); vPower = (1. - life) * step(.25, h1(s + 5.)); vAt = vec4(t, side, n, t); vHigh = life; }
  else { float y = mix(uLo - .06, uHi + uReach * .8, t); p = vec3(shape(y).x, y, 0.) + (up - vec3(0., 1., 0.)) * max(0., y - uHi) * .75; q = p + vec3(0., .01, 0.);
    w = (shape(y).y + .15) * (.8 + .2 * sin(t * 3.1416)); vPower = .62 + .05 * sin(uTime * 7.3) + .035 * lin(uTime * 11., 5.); vAt = vec4(t, side, n, t); vHigh = t; }
  vec4 P = modelViewMatrix * vec4(p, 1.), Q = modelViewMatrix * vec4(q, 1.), C = modelViewMatrix * vec4(shape(p.y).x, p.y, 0., 1.);
  float size = length(modelViewMatrix[1].xyz); vec2 along = Q.xy - P.xy, sideways = normalize(vec2(-along.y, along.x) + 1e-7);
  if (vKind < 1.5) { // ribbons that pass in front of the steel are faint, so the carving stays readable
    vec2 axis = normalize((modelViewMatrix * vec4(0., 1., 0., 0.)).xy + 1e-7); float off = abs(dot(P.xy - C.xy, vec2(-axis.y, axis.x))) / size;
    float front = smoothstep(-.004, .012, (P.z - C.z) / size), over = 1. - smoothstep(shape(p.y).y * .6, shape(p.y).y + .015, off);
    vPower *= 1. - .72 * front * over * (1. - step(uHi, p.y)); }
  P.xy += sideways * side * w * size; if (vKind > 2.5) P.z -= .05 * size;
  gl_Position = projectionMatrix * P;
}`
const FRAG = `
uniform float uTime, uPower; uniform vec3 uHot, uMid, uDeep; varying vec4 vAt; varying float vPower, vHigh, vKind;
${HASH}
void main(){
  float r = abs(vAt.y); vec3 c;
  if (vKind < 1.5) {
    float n = lin(vAt.x * 1.1 + vAt.y * .8, floor(vAt.z + .5) * 9.) * .5 + .5, m = lin(vAt.x * 2.3 - vAt.y * 1.2, floor(vAt.z + .5) * 23. + 7.) * .5 + .5;
    float body = 1. - r - n * .46 - m * .1 - vHigh * .12, flame = smoothstep(0., .09, body);
    float heat = clamp(body * 1.9 + .38 - vHigh * .75, 0., 1.);
    c = mix(uDeep, uMid, smoothstep(.05, .5, heat)); c = mix(c, uHot, smoothstep(.55, 1., heat)); c *= flame * .62 * smoothstep(0., .08, vAt.w);
  } else if (vKind < 2.5) c = mix(uHot, uMid, vHigh) * pow(1. - r, 1.5) * 1.3;
  else { float ends = smoothstep(0., .22, vAt.w) * smoothstep(1., .7, vAt.w); c = uMid * pow(1. - r, 1.15) * ends; }
  gl_FragColor = vec4(c * vPower * uPower, 1.);
}`
function ribbons(from, to) {
  const at = [], pos = [], ix = [], add = (n, kind, steps) => { const o = at.length / 4; for (let i = 0; i <= steps; i++) for (const s of [-1, 1]) { at.push(i / steps, s, n, kind); pos.push(0, from + (to - from) * i / steps, 0) } for (let i = 0; i < steps; i++) { const a = o + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
  add(0, 3, 16); for (let i = 0; i < WRAPS; i++) add(i, 0, STEPS); for (let i = 0; i < LICKS; i++) add(i + 20, 1, 14); for (let i = 0; i < EMBERS; i++) add(i + 60, 2, 2)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(at, 4)); g.setIndex(ix); g.computeBoundingBox(); g.computeBoundingSphere(); return g // position = the middle of the blade, so pages that measure a weapon stay right
}

/** The blade's outline from its foot to its tip: for each height the middle, half width and half thickness. */
function outline(geo, lo, hi) {
  const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, at = (i) => (I ? I.getX(i) : i), bins = Array.from({ length: BINS }, () => null), v = [0, 1, 2].map(() => new THREE.Vector3()), p = new THREE.Vector3()
  for (let f = 0; f < n; f += 3) {
    v.forEach((q, j) => q.fromBufferAttribute(P, at(f + j)))
    for (let i = 0; i <= 8; i++) for (let j = 0; i + j <= 8; j++) {
      p.set(0, 0, 0).addScaledVector(v[0], i / 8).addScaledVector(v[1], j / 8).addScaledVector(v[2], 1 - (i + j) / 8)
      const b = Math.round((p.y - lo) / (hi - lo) * (BINS - 1)); if (b < 0 || b >= BINS) continue
      const e = bins[b] ||= [p.x, p.x, 0]; e[0] = Math.min(e[0], p.x); e[1] = Math.max(e[1], p.x); e[2] = Math.max(e[2], Math.abs(p.z))
    }
  }
  return bins.map((e, i) => { const c = e || bins.slice(i).find(Boolean) || bins.findLast(Boolean); return new THREE.Vector3((c[0] + c[1]) / 2, (c[1] - c[0]) / 2, c[2]) })
}
/** body = the mesh of the blade; its glow picture says what burns. Returns the fire, to be put next to it. */
export function ignite(body, kind) {
  const K = KIND[kind], m = body.material, col = (c) => ({ value: new THREE.Color(c) })
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBlade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlade = position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBlade; uniform float uTime;\n' + NOISE).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float lamp = clamp(max(totalEmissiveRadiance.r, totalEmissiveRadiance.g) * 1.25, 0., 1.); vec3 c = vec3(0.), p = vBlade;
        if (lamp > .01) { vec3 q = p * vec3(30., 20., 30.) - vec3(0., uTime * .55, 0.); float warp = n3(q * .6 + vec3(0., 0., uTime * .25)), crawl = n3(q + warp * 2.4), fine = n3(q * 2.7 + warp * 3. - vec3(0., uTime * .8, 0.)); ${K.body} }
        totalEmissiveRadiance = c * smoothstep(0., .12, lamp); }`)
  }; m.customProgramCacheKey = () => 'fire-' + kind; body.onBeforeRender = tick
  body.geometry.computeBoundingBox()
  const lo = K.from, hi = body.geometry.boundingBox.max.y, num = (v) => ({ value: v })
  const f = new THREE.Mesh(ribbons(lo, hi), new THREE.ShaderMaterial({ uniforms: { uTime: clock, uBlade: num(outline(body.geometry, lo, hi)), uLo: num(lo), uHi: num(hi), uReach: num(K.reach), uGap: num(K.gap), uWide: num(K.wide), uSpeed: num(K.speed), uPower: num(K.power), uHot: col(K.hot), uMid: col(K.mid), uDeep: col(K.deep) }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
  f.name = 'fire'; f.frustumCulled = false; f.onBeforeRender = tick; return f
}
