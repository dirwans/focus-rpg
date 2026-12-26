/* KUTHA ARCTRON — barang 3D tekstur saka Sketchfab (wis dicilikake dening hud-preview/city/tools/make-city-kit.mjs) lan tatanan Skydock.
 * Titike padha karo city-build.js: posisi 3, lereng 3, [u, v, lapis tekstur]. Yen file-e ora kundhuh, kutha tetep nganggo gedhong lawas. */
(function () {
  const C = Math.cos, S = Math.sin, dir = () => (window.ARCADE_BASE || '') + '/assets/arctron/city/', SIZE = 1024, NSIZE = 512;

  /** Shader barang tekstur. LIB lan HUES saka city.js, ben cahya lan kabute padha. */
  const frag = (LIB, FOCAL) => `#version 300 es
precision highp float; precision highp sampler2DArray; in vec3 P, W, N, K; uniform sampler2DArray kc, kn; uniform vec4 cam; uniform vec3 tint, glow; uniform float cz, time, al, ch, near; out vec4 o; ${LIB}
void main(){ if(W.y<-1.) discard; vec3 g=normalize(N), E=normalize(vec3(cam.x-W.x,ch-W.y,cz-${FOCAL}.-W.z)); float z=W.z-cz, l=floor(K.z+.5); vec3 t=texture(kc,vec3(K.xy,l)).rgb, q=texture(kn,vec3(K.xy,l)).rgb;
 vec3 a=dFdx(W), b=dFdy(W); vec2 u=dFdx(K.xy), v=dFdy(K.xy); vec3 r1=cross(b,g), r2=cross(g,a), T=r1*u.x+r2*v.x, B=r1*u.y+r2*v.y; float s=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); vec2 d=(q.xy*2.-1.)*1.25*sign(dot(cross(a,b),g)); vec3 m=normalize(g+T*s*d.x-B*s*d.y);
 float y=dot(t,vec3(.3,.55,.15)); vec3 c=mix(vec3(y),t,.62); c=(c*c*.95+c*.12)*tint;
 vec3 key=normalize(vec3(-.55,.62,-.56)); float k=max(dot(m,key),0.), low=exp(-W.y/620.); k=mix(k,smoothstep(.18,.62,k),.45); vec3 L=lamp(W.xz+m.xz*170.+vec2(0.,-110.));
 vec3 A=mix(vec3(.17,.15,.18),vec3(.44,.38,.42),m.y*.5+.5); vec3 f=c*(A*1.55+vec3(1.28,1.02,.86)*k*1.05+L*(.3+1.3*low)*(.5+.5*max(-m.z,0.)));
 vec3 H=normalize(key+E); f+=(vec3(.9,.74,.62)*k+L*.4)*pow(max(dot(m,H),0.),26.)*.42*(.25+y*1.5); float rim=pow(1.-max(dot(m,E),0.),3.); f+=vec3(.75,.30,.12)*rim*.24*(.4+.6*max(m.y,0.));
 f*=mix(.5,1.,clamp(W.y/130.,0.,1.)); f+=mix(t,glow,.55)*smoothstep(.12,.7,q.b)*(1.5+.15*sin(time*2.3+W.x*.01));
 vec2 sc=(K.xy-vec2(.632,.362))/vec2(.236,.146); if(l>4.5&&min(sc.x,sc.y)>0.&&max(sc.x,sc.y)<1.){ // layar terminal: panel data murub
  vec2 e=abs(sc-.5); float row=floor(sc.x*11.), on=step(.1,fract(sc.x*11.))*step(fract(sc.x*11.),.62)*step(.08,sc.y)*step(sc.y,.3+.6*h(vec2(row,floor(time*.35+row*.3))))*step(1.,row)*step(row,9.); f=glow*(.20+.05*sin(sc.x*150.-time*5.)+.75*on+.6*smoothstep(.44,.5,max(e.x,e.y))); }
 o=vec4(mix(f,FOG,haze(z)*(1.-near)*(.7+.3*exp(-W.y/900.))),1.)*al; }`;

  async function load(gl) {
    const get = async (f) => { const u = dir() + f, r = await fetch(window.optAsset?.(u) ?? u); if (!r.ok) throw new Error(f + ' ' + r.status); return r; }, raw = await new Response((await get('kit.bin')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(raw).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))), D = 4 + n, item = {};
    for (const [k, q] of Object.entries(J.items)) { const g = (T, o, c) => new T(raw, D + o, c), v = q.v; item[k] = { size: q.size, i: g(Uint16Array, q.x, q.i), p: g(Int16Array, q.p, v * 3), n: g(Int8Array, q.n, v * 3), t: g(Uint16Array, q.t, v * 2), l: g(Uint8Array, q.l, v), uv: q.uv, v }; }
    const array = async (k, size, W) => {
      const im = await Promise.all(Array.from({ length: J.layers }, async (_, i) => createImageBitmap(await (await get(`kit-${k}${i}.webp`)).blob(), { resizeWidth: size, resizeHeight: size, premultiplyAlpha: 'none', colorSpaceConversion: 'none' })));
      const t = gl.createTexture(), ext = gl.getExtension('EXT_texture_filter_anisotropic'), A = gl.TEXTURE_2D_ARRAY; gl.activeTexture(gl.TEXTURE0 + W); gl.bindTexture(A, t); gl.texStorage3D(A, Math.log2(size) + 1, gl.RGBA8, size, size, J.layers); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      im.forEach((b, i) => { gl.texSubImage3D(A, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close(); }); gl.generateMipmap(A); gl.texParameteri(A, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(A, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (ext) gl.texParameterf(A, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.activeTexture(gl.TEXTURE0); return t;
    };
    const [kc, kn] = [await array('c', SIZE, 4), await array('n', NSIZE, 5)]; return { kc, kn, item };
  }

  /** Kumpulan barang dadi siji wujud. add(jeneng, x, y, z, ukuran | [x, y, z], puteran) */
  class Pile {
    constructor(item) { this.item = item; this.v = []; }
    add(k, x, y, z, s = 1, ry = 0) {
      const q = this.item[k], [a, b, c] = Array.isArray(s) ? s : [s, s, s], o = C(ry), e = S(ry), V = q.v;
      for (const i of q.i) { const X = q.p[i] / 4 * a, Y = q.p[i + V] / 4 * b, Z = q.p[i + V * 2] / 4 * c, l = q.n[i] / a, m = q.n[i + V] / b, n = q.n[i + V * 2] / c, h = Math.hypot(l, m, n) || 1; this.v.push(x + X * o - Z * e, y + Y, z + X * e + Z * o, (l * o - n * e) / h, m / h, (l * e + n * o) / h, q.uv[0] + q.t[i] / 65535 * q.uv[1], q.uv[0] + q.t[i + V] / 65535 * q.uv[1], q.l[i]); }
      return this;
    }
  }
  const Q = Math.PI / 2;

  /* ---------- tatanan ---------- */
  const lit = (h, b = 1) => [1, h, b], DARK = [2, 0, 1];
  /** Lantai dermaga ing dhuwur 700, amba 2r. */
  const slab = (p, r) => { for (const x of [-0.5, 0.5]) for (const z of [290, 860]) p.add('floor', x * r, 700, z, [r / 814, 1, 0.7]); return p; };
  const rail = (k, a, b) => { for (let x = a + 20; x < b; x += 130) k.box(x - 6, 730, 14, x + 6, 868, 26, DARK); k.pipe([a, 868, 20], [b, 868, 20], 8, lit(0, 0.8), 5); k.pipe([a, 800, 20], [b, 800, 20], 5, DARK, 5); };
  const door = (k, h) => { k.quad([-300, 0, 215], [300, 0, 215], [300, 600, 215], [-300, 600, 215], lit(h, 0.4)); for (let y = 50; y < 560; y += 112) k.box(-300, y, 170, 300, y + 70, 208, DARK, 10); for (const s of [-1, 1]) { k.box(s * 400 - 100, 0, 190, s * 400 + 100, 696, 1100, DARK); k.box(s * 296 - 7, 30, 18, s * 296 + 7, 592, 34, lit(h)); } k.box(-300, 592, 16, 300, 608, 36, lit(h)); };
  const SETS = {
    /** Kios saka kontainer: kothak bukakan ing ngisor, tumpukan kargo ing ndhuwur. */
    stall: (p) => p.add('cell', 0, 0, 40, [1.12, 1.22, 0.56]).add('pod', -120, 806, 60, [0.72, 0.62, 0.58]).add('corner', 262, 806, 70, [0.42, 0.5, 0.5], Q * 2).add('ac', 255, 1136, 60, 0.62, -Q).add('pod', -190, 1279, 90, [0.46, 0.4, 0.42], Q).add('sky', 30, 1279, 60, 0.5).add('acs', -385, 330, 60, 0.6, Q).add('ladder', 400, 0, -60, [0.8, 1.06, 0.8], Q).add('post', -372, 0, -196, [0.5, 1.12, 0.5]).add('post', 372, 0, -196, [0.5, 1.12, 0.5]).add('beam', 0, 790, -200, [0.6, 0.6, 0.93], Q),
    stallGlow: (k, h) => { k.box(-300, 60, 250, 300, 720, 262, DARK); for (const y of [230, 400, 570]) { k.box(-290, y, 170, 290, y + 14, 250, DARK); for (let i = 0; i < 5; i++) if ((i * 7 + y) % 3) k.box(-250 + i * 108, y + 26, 226, -180 + i * 108, y + 110, 248, i % 2 ? lit(h, 0.75) : DARK, 6); } k.box(-300, 736, -150, 300, 750, -128, lit(h)); for (const s of [-1, 1]) k.box(s * 318 - 6, 90, -186, s * 318 + 6, 700, -176, lit(h)); },
    /** Panggung kargo ing mburi kios, tanggane medhun menyang alun-alun. */
    deck: (p) => p.add('deck', 0, 0, 0, [0.84, 1, 0.6]).add('pod', -250, 330, 60, 0.62).add('pod', -230, 800, 70, [0.5, 0.46, 0.5], Q).add('corner', 190, 330, 90, 0.56, Q).add('ac', 200, 700, 80, 0.8, Q * 2.2),
    stair: (p) => p.add('stair', 0, 0, 0, [0.34, 0.63, 0.4]),
    /** Dermaga: gedhong kontainer cendhek, lawange ing tengah. */
    dock: (p) => { for (const s of [-1, 1]) p.add('post', s * 345, 0, 60, [1.1, 1.05, 1.1]).add('post', s * 345, 0, 700, [1.1, 1.05, 1.1]).add('ac', s * 330, 790, 40, 0.34, s > 0 ? -Q : Q); return p.add('beam', 0, 720, 60, [1.1, 0.9, 0.94], Q).add('deck', 0, 690, 420, [0.68, 0.86, 0.8]).add('pod', -170, 975, 460, 0.56, 0).add('corner', 225, 975, 470, 0.46, Q).add('ladder', -372, 0, 30, [0.8, 1.3, 0.8], 0); },
    dockGlow: (k, h) => { k.quad([-300, 0, 215], [300, 0, 215], [300, 720, 215], [-300, 720, 215], lit(h, 0.4)); for (let y = 60; y < 660; y += 118) k.box(-300, y, 170, 300, y + 74, 208, DARK, 10); for (const s of [-1, 1]) { k.box(s * 392 - 14, 0, 120, s * 392 + 14, 700, 800, DARK); k.box(s * 296 - 7, 40, 22, s * 296 + 7, 706, 38, lit(h)); } k.box(-300, 706, 20, 300, 722, 40, lit(h)); },
    /** Dermaga dhuwur ing mburi: siji lawang (bay), isen-isen (fill), kantor komando (hq), tumpukan kargo (stack), tangga (side). */
    bay: (p) => { for (const s of [-1, 1]) p.add('post', s * 455, 0, 40, [1.1, 0.96, 1.1]).add('post', s * 335, 0, 40, [0.9, 0.96, 0.9]); return slab(p, 500).add('beam', 0, 632, 30, [1.1, 0.9, 1.16], Q).add('ladder', 396, 0, 30, [0.7, 0.92, 0.7]).add('acs', -396, 420, 60, 0.28); },
    bayGlow: (k, h) => { door(k, h); rail(k, -500, 500); },
    fill: (p) => { for (const s of [-1, 1]) p.add('post', s * 372, 0, 40, [1.1, 0.96, 1.1]); return slab(p, 400).add('beam', 0, 632, 30, [1.1, 0.9, 0.93], Q).add('pod', -178, 0, 330, [0.4, 0.8, 0.56]).add('corner', 178, 0, 330, [0.46, 0.46, 0.6]).add('pod', 178, 304, 340, [0.4, 0.4, 0.56]); },
    fillGlow: (k) => { k.box(-400, 0, 560, 400, 696, 1100, DARK); rail(k, -400, 400); for (const x of [-200, 200]) k.box(x - 46, 612, 60, x + 46, 624, 90, lit(3, 1.1)); },
    hq: (p) => { SETS.bay(p); for (const s of [-1, 1]) p.add('post', s * 560, 0, 60, [1.2, 1.78, 1.2]).add('pod', s * 330, 726, 760, [0.62, 0.62, 0.7]); return p.add('window', 0, 726, 330, [0.86, 0.84, 1]).add('floor', 0, 1230, 560, [1.42, 1.2, 0.96]).add('ac', -330, 1262, 560, 0.62, Q).add('sky', 60, 1262, 520, 0.8).add('acs', 330, 1262, 460, 0.6); },
    hqGlow: (k, h) => { door(k, h); rail(k, -540, 540); k.box(-500, 740, 420, 500, 1200, 460, lit(3, 0.5)); for (const s of [-1, 1]) { k.box(s * 548 - 7, 760, 22, s * 548 + 7, 1240, 34, lit(h)); k.pipe([s * 420, 1262, 700], [s * 420, 1262 + (s > 0 ? 520 : 380), 700], 9, DARK, 6); } k.pipe([330, 1640, 700], [510, 1640, 700], 6, DARK, 5); k.box(-520, 1262, 160, 520, 1274, 176, lit(h)); for (const y of [1190, 1270]) k.pipe([-560, y, 0], [-800, y, 0], 10, DARK, 6); },
    stack: (p) => p.add('pod', -160, 730, 460, 0.74).add('corner', 330, 730, 420, 0.62, Q).add('pod', -90, 1294, 470, [0.62, 0.56, 0.6], Q).add('acs', 330, 1140, 400, 0.72).add('corner', -120, 1721, 470, 0.42, Q).add('ladder', -330, 730, 150, [0.8, 0.74, 0.8]).add('sky', 330, 1340, 420, 0.7),
    stackS: (p) => p.add('pod', -60, 730, 470, [0.62, 0.6, 0.62]).add('corner', 300, 730, 430, 0.44, Q * 2).add('ac', -120, 1188, 460, 0.6, -Q).add('acs', 120, 1188, 470, 0.5),
    side: (p) => p.add('stair', 0, 0, 0, [0.13, 0.9, 0.4], Q),
    /** Landasan cendhek tanpa pager, ben pesawat ora nembus apa-apa. */
    pad: (p) => { for (const x of [-250, 250]) for (const z of [-235, 235]) p.add('floor', x, 158, z, [0.6, 1, 0.57]); for (const s of [-1, 1]) p.add('beam', 0, 78, s * 420, [1, 1, 1.12], Q).add('post', s * 440, 0, -400, [1, 0.22, 1]).add('post', s * 440, 0, 400, [1, 0.22, 1]); return p.add('post', 0, 0, -400, [1, 0.22, 1]); },
    padGlow: (k, h) => { k.box(-480, 0, -400, 480, 150, 440, DARK); const n = 40, R = 330; for (let i = 0; i < n; i++) if (i % 5 < 4) { const a = i / n * Q * 4, b = (i + 1) / n * Q * 4, p = (g, r) => [C(g) * r, 197, S(g) * r]; k.tri(p(a, R), p(b, R), p(b, R + 16), lit(h, 0.9), [0, 1, 0]); k.tri(p(a, R), p(b, R + 16), p(a, R + 16), lit(h, 0.9), [0, 1, 0]); } for (const x of [-455, 455]) for (const z of [-430, 400]) k.box(x - 12, 188, z - 12, x + 12, 226, z + 12, lit(3, 1.2)); },
    ship: (p) => p.add('ship', 0, 0, 0, 1.05),
    /** Menara dermaga: tiyang besi, kabin kontainer ing ndhuwur, papan jadwal ing ngarep. */
    tower: (p) => { p.add('floor', 0, 0, 0, [0.66, 1.4, 0.66]); for (const x of [-1, 1]) for (const z of [-1, 1]) p.add('post', x * 165, 30, z * 165, [0.8, 0.8, 0.8]).add('post', x * 165, 610, z * 165, [0.7, 0.8, 0.7]); for (const y of [400, 830]) for (const s of [-1, 1]) p.add('beam', 0, y, s * 165, [0.55, 0.55, 0.4], Q).add('beam', s * 165, y, 0, [0.55, 0.55, 0.4]); return p.add('pod', 0, 42, 20, [0.3, 0.42, 0.34]).add('ladder', 40, 30, 120, [0.9, 1.52, 0.9]).add('floor', 0, 1180, 0, [0.72, 1.2, 0.72]).add('cross', 0, 1212, 0, [0.56, 0.52, 0.56]).add('floor', 0, 1552, 0, [0.62, 1, 0.62]).add('sky', 60, 1580, 40, 0.5).add('acs', -130, 1580, 60, 0.42).add('acs', 330, 700, 20, 0.5, Q); },
    towerGlow: (k, h) => {
      for (const [a, b] of [[60, 400], [440, 830], [870, 1180]]) for (const s of [-1, 1]) { k.pipe([s * 165, a, 165], [-s * 165, b, 165], 10, DARK, 6); k.pipe([s * 165, a, -165], [s * 165, b, 165], 10, DARK, 6); }
      k.box(-340, 408, -250, 340, 850, -196, DARK, 14); for (const s of [-1, 1]) k.pipe([s * 165, 640, -165], [s * 200, 640, -220], 16, DARK, 6); k.box(-340, 862, -246, 340, 870, -230, lit(1, 0.9)); // pigura papan + garis cyan cilik
      k.box(-176, 1290, -176, 176, 1480, 176, lit(3, 0.5)); k.box(-60, 1230, -120, 60, 1370, -60, DARK, 10); // cahya kabin
      k.pipe([-46, 1580, 0], [-46, 1920, 0], 9, DARK, 6); k.pipe([70, 1600, 30], [70, 1790, 30], 6, DARK, 6); for (const y of [1700, 1790]) k.pipe([-120, y, 0], [28, y, 0], 5, DARK, 5); k.box(-54, 1920, -8, -38, 1944, 8, lit(2, 1.3)); k.box(63, 1790, 22, 77, 1808, 38, lit(2, 1.3));
      for (const s of [-1, 1]) k.box(s * 232 - 12, 1178, -244, s * 232 + 12, 1202, -220, lit(3, 1.3));
    },
    /** Terminal: layar sing asline, digedhekake sithik. */
    term: (p) => p.add('term', 0, 0, 0, 1.3, -0.42),
    cargo: (p) => p.add('pod', -20, 0, 0, 0.36).add('pod', 0, 275, 10, [0.26, 0.22, 0.26], 0.5),
    fence: (p) => p.add('wall', 0, 0, 0, [0.34, 1.3, 0.8]).add('acs', 0, 780, 10, 0.62),
  };
  window.ArcadeCityKit = { load, frag, Pile, SETS };
})();
