/* Light behind a moving edge, after the crescents of blender-workshop (three_slashes_glowing) and the ribbon of godot-diaochan/vfx/simple_trail.gd:
 * a thin bright line where the tip passed, silk streaks behind it, torn open and thinner toward the tail. Nothing is copied from there; the streaks are made in the shader. */
import * as THREE from 'three'

const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`
/** colors = [line, silk, tail]; life = seconds the light stays; edge() gives [inner point, outer point] in the world. */
export function trail({ colors, life = 0.17, max = 90, power = 1 }) {
  const SUB = 6, N = max * SUB, pos = new Float32Array(N * 6), uv = new Float32Array(N * 6), geo = new THREE.BufferGeometry(), idx = []
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('info', new THREE.BufferAttribute(uv, 3)); for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } geo.setIndex(idx)
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: new THREE.Color(colors[0]) }, b: { value: new THREE.Color(colors[1]) }, c: { value: new THREE.Color(colors[2]) }, power: { value: power } },
    vertexShader: `attribute vec3 info; varying vec3 q; void main(){ q=info; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 a,b,c; uniform float power; varying vec3 q; ${NOISE}
      void main(){ float u=q.x, v=q.y, s=q.z; // u: age 0..1, v: 0 inside, 1 the tip, s: metres along the way
        float silk=n(vec2(v*26.,s*1.3))*.55+n(vec2(v*61.,s*2.6+7.))*.45, rag=n(vec2(v*9.+3.,s*4.));
        float inner=mix(.12,.93,pow(u,.62))+(rag-.5)*.34;                     // the inside is eaten away toward the tail: a crescent
        float body=smoothstep(inner,inner+.3,v)*smoothstep(1.,.965,v);
        float torn=smoothstep(u*1.05-.12,u*1.05+.2,silk+.16);                 // streaks let go one by one
        float rim=smoothstep(.9,.965,v)*smoothstep(1.,.975,v)*(1.-smoothstep(.55,1.,u));
        float fade=pow(1.-u,1.25)*smoothstep(0.,.05,u);
        vec3 col=mix(c,b,smoothstep(.25,.95,v)*(1.-u*.65)); col=mix(col,a,rim*.9+.35*pow(silk,3.)*(1.-u));
        float k=(body*torn*(.22+.75*silk*silk)+rim*1.1)*fade*power; gl_FragColor=vec4(col*k,1.); }` })
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; let P = [], way = 0
  const cr = (a, b, c, d, u, out) => { const u2 = u * u, u3 = u2 * u; for (const k of ['x', 'y', 'z']) out[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u3); return out }
  const A = new THREE.Vector3(), B = new THREE.Vector3()
  return { mesh, clear() { P = []; mesh.visible = false },
    /** strength 0 = no new light; the old goes on fading. */
    update(edge, t, on) { if (P.length && t < P[0].t) P = []
      if (edge && (!P.length || t > P[0].t + 1e-4)) { if (P.length) way += edge[1].distanceTo(P[0].b); P.unshift({ a: edge[0], b: edge[1], t, on, s: way }) }
      while (P.length > max - 1 || (P.length > 1 && t - P.at(-1).t > life + 0.05)) P.pop()
      let n = 0; const put = (a, b, u, s) => { const i = n * 6; a.toArray(pos, i); b.toArray(pos, i + 3); uv.set([u, 0, s, u, 1, s], i); n++ }
      for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]
        for (let k = 0; k < SUB; k++) { const f = k / SUB, on = p1.on + (p2.on - p1.on) * f, u = Math.min(1, (t - (p1.t + (p2.t - p1.t) * f)) / life); put(cr(p0.a, p1.a, p2.a, p3.a, f, A), cr(p0.b, p1.b, p2.b, p3.b, f, B), 1 - (1 - u) * on, p1.s + (p2.s - p1.s) * f) } }
      mesh.visible = n > 1; geo.setDrawRange(0, Math.max(0, n - 1) * 6); geo.attributes.position.needsUpdate = geo.attributes.info.needsUpdate = true } }
}

const canvas = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.translate(size / 2, size / 2); draw(x, size / 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }, rnd = (i) => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5; return v - Math.floor(v) }
/** A star of thin needles of different length, for a hit. */
export const burst = () => canvas(512, (x, R) => { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46; i++) { const a = rnd(i) * 6.283, l = R * (0.3 + 0.68 * rnd(i + 50) ** 2), w = R * (0.006 + 0.016 * rnd(i + 99)), g = x.createLinearGradient(0, 0, l, 0); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.rotate(a); x.fillStyle = g; x.beginPath(); x.moveTo(R * 0.04, 0); x.lineTo(l * 0.35, -w); x.lineTo(l, 0); x.lineTo(l * 0.35, w); x.fill(); x.restore() } const g = x.createRadialGradient(0, 0, 0, 0, 0, R * 0.3); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.35, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-R, -R, 2 * R, 2 * R) })
/** A wave seen from above: sharp outside, brushed inside. */
export const wave = () => canvas(1024, (x, R) => { x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(0, 0, R * 0.55, 0, 0, R * 0.98); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,.16)'); g.addColorStop(0.95, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { const a = rnd(i) * 6.283, l = 0.05 + 0.25 * rnd(i + 300), r = R * (0.55 + 0.42 * rnd(i + 600)); x.strokeStyle = `rgba(0,0,0,${0.25 + 0.6 * rnd(i + 900)})`; x.lineWidth = 2 + 7 * rnd(i + 1200); x.beginPath(); x.arc(0, 0, r, a, a + l); x.stroke() } })
/** Broken ground: dark gaps that taper and fork, with a glow in them. */
export const cracks = (glow) => canvas(1024, (x, R) => { const arm = (px, py, a, l, w, d, seed) => { let k = 0; const steps = 9; for (let i = 0; i < steps; i++) { const na = a + (rnd(seed + i * 3.3) - 0.5) * 1.1, s = l / steps * (0.6 + 0.8 * rnd(seed + i * 7.7)), qx = px + Math.cos(na) * s, qy = py + Math.sin(na) * s; x.lineWidth = Math.max(0.6, w * (1 - i / steps)); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy; if (d && rnd(seed + i * 11) > 0.5 && k++ < 3) arm(px, py, na + (rnd(seed + i) > 0.5 ? 0.8 : -0.8), l * 0.35, w * (1 - i / steps) * 0.6, d - 1, seed + 40 + i) } }
  x.lineCap = 'round'; const all = () => { for (let i = 0; i < 13; i++) arm(0, 0, i / 13 * 6.283 + rnd(i) * 0.4, R * (0.55 + 0.4 * rnd(i + 20)), 13, 2, i * 101) }; if (glow) { x.strokeStyle = 'rgba(255,190,90,.55)'; x.shadowColor = '#ff9a30'; x.shadowBlur = 16 } else x.strokeStyle = '#05060a'; all() })
