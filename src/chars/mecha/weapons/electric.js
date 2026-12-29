/* Living electricity for a blade, all in shaders: bolts that jump along the steel and change shape many times a second, sparks that fly off, a soft glow, and power that runs through the lamps to the tip.
 * It runs by itself on every page (no update call needed). One extra draw call, under 1,000 triangles. */
import * as THREE from 'three'

const BOLTS = 11, STEPS = 22, SPARKS = 16
export const clock = { value: 0 }, tick = () => { clock.value = performance.now() / 1000 % 3600 }
export const HASH = 'float h1(float n){ return fract(sin(mod(n, 971.) * 12.9898 + 4.1) * 43758.5453); }\nfloat lin(float x, float s){ float i = floor(x); return mix(h1(i + s), h1(i + 1. + s), fract(x)) * 2. - 1.; }\n'
const VERT = `
attribute vec4 aBolt; // place along the ribbon 0-1, side -1 / 1, number, kind (0 bolt, 1 spark, 2 glow)
uniform float uTime, uFrom, uTo, uWide, uDeep; varying vec2 vAt; varying float vPower, vKind;
${HASH}
vec3 skin(float y, float a, float r){ float tip = 1. - smoothstep(uTo - .1, uTo, y) * .93; return vec3(cos(a) * uWide * tip * r, y, sin(a) * uDeep * tip * r); }
vec3 bolt(float t, float n, float beat){
  float s = n * 37. + beat * 13.7, len = mix(.1, .34, h1(s + 1.)), y0 = mix(uFrom, uTo - len * .8, h1(s + 2.)), a = h1(s + 3.) * 6.283, turn = (h1(s + 4.) - .5) * 3.4, arch = sin(t * 3.1416);
  float shake = floor(uTime * 24.) * 5.3, jag = lin(t * 7., s + shake) * .6 + lin(t * 17., s + 50. + shake) * .4;
  return skin(min(y0 + len * t, uTo + .01), a + turn * t + jag * .5 * arch, 1.04 + arch * (h1(s + 5.) * h1(s + 8.) * 1.7 + .12)) + arch * vec3(lin(t * 9., s + 80. + shake), lin(t * 11., s + 110. + shake) * .8, lin(t * 9., s + 140. + shake)) * .011;
}
void main(){
  float t = aBolt.x, n = aBolt.z; vKind = aBolt.w; vAt = vec2(t, aBolt.y); vec3 p, q; float w;
  if (vKind < .5) { float rate = 3.5 + h1(n) * 4., k = uTime * rate + h1(n + 9.) * 7., beat = floor(k), life = fract(k); p = bolt(t, n, beat); q = bolt(t + .03, n, beat); float on = step(.3, h1(beat * 3.1 + n * 17.)); vPower = on * (1. - life * life) * (.6 + .4 * h1(floor(uTime * 30.) + n)); w = mix(.0045, .0075, h1(n + beat)) * (.35 + .65 * sin(clamp(t, .02, .98) * 3.1416)); }
  else if (vKind < 1.5) { float k = uTime * (1.3 + h1(n)) + h1(n + 3.) * 9., beat = floor(k), life = fract(k), s = n * 11. + beat * 7.3, a = h1(s) * 6.283; vec3 from = skin(mix(uFrom, uTo, h1(s + 1.)), a, 1.), go = vec3(cos(a), (h1(s + 2.) - .3) * 1.2, sin(a)) * mix(.03, .1, h1(s + 3.)); p = from + go * (life + t * .09); q = p + go * .01; vPower = (1. - life) * step(.35, h1(s + 5.)); w = .0022; }
  else { float y = mix(uFrom - .07, uTo + .07, t); p = vec3(0., y, 0.); q = p + vec3(0., .01, 0.); vPower = .26 + .07 * sin(uTime * 9.) + .1 * h1(floor(uTime * 14.)); w = uWide * 2.7; }
  vec4 P = modelViewMatrix * vec4(p, 1.), Q = modelViewMatrix * vec4(q, 1.); float size = length(modelViewMatrix[1].xyz); vec3 d = Q.xyz - P.xyz; vec2 side = normalize(vec2(-d.y, d.x) + 1e-7); P.xy += side * aBolt.y * w * size; if (vKind < 1.5) P.z += .002 * size;
  gl_Position = projectionMatrix * P;
}`
const FRAG = `
uniform vec3 uTint; varying vec2 vAt; varying float vPower, vKind;
void main(){
  float r = abs(vAt.y); vec3 c;
  if (vKind < 1.5) { float core = smoothstep(.34, .12, r), haze = pow(1. - r, 2.2); c = uTint * haze * .75 + vec3(.85, .97, 1.) * core * 1.1; }
  else { float ends = smoothstep(0., .14, vAt.x) * smoothstep(1., .86, vAt.x); c = uTint * pow(1. - r, 2.4) * ends * .5; }
  gl_FragColor = vec4(c * vPower, 1.);
  #include <colorspace_fragment>
}`

function ribbons(from, to) {
  const at = [], pos = [], ix = [], add = (n, kind, steps) => { const o = at.length / 4; for (let i = 0; i <= steps; i++) for (const s of [-1, 1]) { at.push(i / steps, s, n, kind); pos.push(0, from + (to - from) * i / steps, 0) } for (let i = 0; i < steps; i++) { const a = o + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
  add(0, 2, 8); for (let i = 0; i < BOLTS; i++) add(i + 1, 0, STEPS); for (let i = 0; i < SPARKS; i++) add(i + 40, 1, 1)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBolt', new THREE.Float32BufferAttribute(at, 4)); g.setIndex(ix); g.computeBoundingBox(); g.computeBoundingSphere(); return g // position = the middle of the blade, so pages that measure a weapon stay right
}
/** body = the mesh of the blade; its glow picture is the charged part. Returns the lightning, to be put next to it. */
export function electrify(body, { from, to, wide, deep, tint }) {
  const color = { value: new THREE.Color(tint) }, m = body.material
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: clock, uVolt: color }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBlade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlade = position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBlade; uniform float uTime; uniform vec3 uVolt;\n' + HASH).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float lamp = max(totalEmissiveRadiance.g, totalEmissiveRadiance.b), y = vBlade.y, side = vBlade.x * 60. + vBlade.z * 90.; // plasma that runs to the tip
        float flow = lin(y * 26. - uTime * 7. + side * .35, 3.) * .5 + lin(y * 61. - uTime * 15. - side, 31.) * .5, vein = pow(max(0., 1. - abs(flow) * 2.6), 3.), surge = fract(uTime * .55) * 1.7 - .25, wave = exp(-pow((y - surge) * 9., 2.)), jolt = .85 + .3 * h1(floor(uTime * 18.));
        totalEmissiveRadiance = uVolt * lamp * (.4 + .4 * (flow * .5 + .5) + wave * .7) * jolt + mix(uVolt, vec3(1.), .6) * lamp * lamp * (vein * .75 + wave * .5) * jolt; }`)
  }; m.customProgramCacheKey = () => 'electric'; body.onBeforeRender = tick
  const l = new THREE.Mesh(ribbons(from, to), new THREE.ShaderMaterial({ uniforms: { uTime: clock, uTint: color, uFrom: { value: from }, uTo: { value: to }, uWide: { value: wide }, uDeep: { value: deep } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); l.name = 'lightning'; l.frustumCulled = false; l.onBeforeRender = tick; return l
}
