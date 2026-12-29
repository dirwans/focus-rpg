/* Glowing eyes and lamps of the helmets. The outlines are traced from the art of each set (pixels of its front picture), cut out of the surface of the finished 3D helmet and drawn on top of it with their own light:
 * a bright core from the picture itself and a soft halo in the colour of the set. One draw call per helmet, no light, tone mapping or postprocessing needed, so it looks the same in the field, in the city and on Low.
 * tint = colour of the halo; per eye: p = outline, s = strength (1 = eye, less = small lamp); lift = metres forward when a brow covers it; ear = a round lamp on the disc at the ear, as part of its radius; dim = weaker halo and dark = shaded hollow around the eyes, for white eyes on a white helmet; grow = size, for eyes too narrow to see at combat size. */
import * as THREE from 'three'

export const EYES = {
  warrior: {
    1: { tint: 0xffa62e, eyes: [{ p: [[334.8, 101.5],[337.2, 108.8],[340.5, 112.8],[350.0, 118.5],[359.0, 127.5],[368.2, 132.0],[373.5, 136.0],[375.2, 135.8],[377.5, 133.0],[382.2, 131.8],[386.5, 129.0],[392.2, 126.8],[396.5, 118.8],[401.8, 115.5],[407.5, 109.8],[410.0, 103.2],[409.8, 100.5],[407.5, 100.0],[394.8, 107.5],[389.0, 109.2],[384.2, 112.8],[376.2, 115.8],[369.5, 115.8],[359.5, 112.8],[357.2, 110.0],[345.0, 104.8],[339.2, 101.0],[335.5, 100.0]] }] },
    32: { tint: 0x22e4ff, eyes: [{ p: [[344.0, 144.0],[348.0, 143.5],[361.8, 152.0],[379.2, 163.0],[396.8, 151.5],[414.2, 141.5],[418.0, 141.5],[416.0, 148.0],[398.0, 159.0],[383.8, 167.2],[379.2, 164.0],[373.5, 166.5],[360.5, 160.0],[347.5, 153.0],[343.8, 148.5]] }] },
    42: { tint: 0xe24dff, lift: 0.05, grow: 1.6, eyes: [{ p: [[378.0, 178.8],[378.2, 180.8],[381.8, 184.2],[383.5, 184.5],[385.5, 186.8],[386.8, 186.2],[386.8, 184.5],[384.5, 183.8],[383.2, 181.0],[379.2, 178.5]] }, { p: [[441.5, 175.5],[436.0, 178.2],[432.2, 182.0],[430.5, 185.5],[430.8, 186.8],[434.8, 184.5],[437.5, 180.8],[441.5, 177.8]] }] },
    55: { tint: 0xff1208, eyes: [] },
  },
  ranger: {
    1: { tint: 0xcfe4ff, grow: 1.7, dim: 0.65, dark: 0.9, eyes: [{ p: [[1241.0, 1046.5],[1240.8, 1050.2],[1242.2, 1053.8],[1244.0, 1055.5],[1246.2, 1056.0],[1250.5, 1058.8],[1253.8, 1058.5],[1261.2, 1052.5],[1260.8, 1051.2],[1246.2, 1045.0],[1242.5, 1045.0]] }, { p: [[1224.5, 1033.0],[1224.0, 1034.2],[1225.2, 1039.8],[1228.5, 1043.8],[1231.2, 1043.8],[1232.0, 1041.5],[1230.5, 1036.0],[1228.8, 1034.2]] }, { p: [[1398.8, 1046.5],[1396.2, 1044.8],[1392.5, 1045.0],[1378.5, 1051.0],[1378.0, 1052.2],[1384.0, 1057.5],[1388.2, 1058.8],[1397.5, 1053.8],[1399.0, 1050.2]] }, { p: [[1415.2, 1033.0],[1411.5, 1034.0],[1408.2, 1037.0],[1408.2, 1044.2],[1410.8, 1043.5],[1414.5, 1039.8],[1415.8, 1035.2]] }, { p: [[1253.0, 1098.5],[1254.2, 1102.8],[1257.0, 1105.5],[1264.5, 1109.8],[1269.0, 1109.8],[1270.5, 1107.0],[1273.0, 1106.5],[1267.2, 1103.0],[1254.2, 1098.0]] }, { p: [[1235.0, 1089.8],[1238.0, 1094.5],[1240.8, 1094.2],[1240.2, 1091.0]] }, { p: [[1386.8, 1098.5],[1384.5, 1098.0],[1368.2, 1105.0],[1366.8, 1106.5],[1371.5, 1109.8],[1375.2, 1109.8],[1382.8, 1105.5],[1385.5, 1102.8]] }, { p: [[1404.8, 1089.5],[1403.5, 1089.0],[1399.0, 1091.2],[1398.0, 1092.5],[1398.2, 1093.8],[1399.5, 1094.8],[1401.8, 1094.5],[1403.5, 1092.8]] }] },
    32: { tint: 0x2fb0ff, eyes: [{ p: [[1176.2, 1169.2],[1177.5, 1165.5],[1197.5, 1155.5],[1215.0, 1148.5],[1235.0, 1141.0],[1247.0, 1137.2],[1247.5, 1141.0],[1240.0, 1146.8],[1222.5, 1153.5],[1210.0, 1158.0],[1197.5, 1164.2],[1180.5, 1171.8]] }, { s: 0.6, p: [[1183.0, 1070.5],[1185.0, 1056.8],[1188.8, 1051.0],[1193.8, 1050.5],[1197.5, 1054.2],[1197.5, 1065.5],[1192.5, 1071.8],[1186.2, 1074.2]] }, { s: 0.8, ear: 0.8, p: [[1359.4, 1093.9],[1357.6, 1103.8],[1352.4, 1111.8],[1344.9, 1116.2],[1336.5, 1116.2],[1329.0, 1111.8],[1323.8, 1103.8],[1322.0, 1093.9],[1323.8, 1084.1],[1329.0, 1076.1],[1336.5, 1071.7],[1344.9, 1071.7],[1352.4, 1076.1],[1357.6, 1084.1]] }] },
    42: { tint: 0xff8418, grow: 1.2, eyes: [{ p: [[1220.8, 1119.0],[1215.2, 1119.0],[1214.2, 1120.8],[1193.5, 1128.0],[1189.0, 1130.2],[1188.5, 1131.5],[1201.2, 1128.8],[1209.5, 1126.0],[1213.2, 1125.8]] }, { p: [[1182.8, 1134.0],[1179.5, 1134.0],[1176.2, 1135.8],[1167.5, 1138.0],[1167.0, 1140.0],[1171.2, 1140.0],[1175.2, 1138.8]] }, { s: 0.6, p: [[1146.8, 1092.2],[1146.0, 1094.5],[1146.8, 1097.5],[1146.8, 1108.2],[1145.0, 1116.2],[1147.8, 1116.8],[1148.0, 1118.0],[1149.0, 1118.2],[1149.8, 1116.8],[1148.0, 1116.2],[1148.0, 1113.5],[1151.0, 1105.5],[1160.8, 1095.5],[1158.5, 1094.8],[1154.2, 1095.0]] }, { s: 0.6, p: [[1336.8, 1112.0],[1336.0, 1112.0],[1335.5, 1113.8],[1333.2, 1116.0],[1331.2, 1116.0],[1329.5, 1113.0],[1329.8, 1110.0],[1309.2, 1109.0],[1305.2, 1107.0],[1302.0, 1108.2],[1301.0, 1109.5],[1301.5, 1111.8],[1304.2, 1112.5],[1308.0, 1112.0],[1308.2, 1114.2],[1306.2, 1116.0],[1305.8, 1118.2],[1304.0, 1120.5],[1300.8, 1130.2],[1297.0, 1134.5],[1296.5, 1139.8],[1300.5, 1139.8],[1301.0, 1138.2],[1305.5, 1136.0],[1308.8, 1135.5],[1316.8, 1129.5],[1323.8, 1125.5],[1335.8, 1116.2]] }] },
    55: { tint: 0x18f2e2, grow: 1.35, eyes: [{ p: [[1221.8, 1144.0],[1204.2, 1152.8],[1192.5, 1157.0],[1184.2, 1161.8],[1177.5, 1164.0],[1173.0, 1166.2],[1171.2, 1168.5],[1172.5, 1169.8],[1174.2, 1169.8],[1186.5, 1164.0],[1189.2, 1163.8],[1195.5, 1160.0],[1203.5, 1158.0],[1209.2, 1157.8],[1215.8, 1154.5],[1220.8, 1149.5],[1221.8, 1149.5]] }, { s: 0.7, ear: 0.8, p: [[1342.3, 1113.5],[1340.0, 1125.1],[1333.5, 1134.5],[1324.0, 1139.7],[1313.5, 1139.7],[1304.0, 1134.5],[1297.5, 1125.1],[1295.1, 1113.5],[1297.5, 1101.8],[1304.0, 1092.5],[1313.5, 1087.3],[1324.0, 1087.3],[1333.5, 1092.5],[1340.0, 1101.8]] }] },
  },
  technician: {
    1: { tint: 0x1cf2e6, eyes: [{ p: [[1208.8, 1038.0],[1213.8, 1042.0],[1222.5, 1051.2],[1230.5, 1065.0],[1234.5, 1077.5],[1222.5, 1072.5],[1208.0, 1067.5]] }, { p: [[1431.0, 1038.0],[1432.0, 1042.5],[1429.0, 1067.5],[1422.0, 1071.2],[1405.2, 1077.5],[1410.8, 1062.5],[1419.5, 1050.0]] }] },
    32: { tint: 0xff641a, grow: 1.5, eyes: [{ p: [[1292.8, 1090.5],[1290.5, 1090.0],[1286.8, 1092.0],[1286.8, 1094.5],[1284.8, 1096.5],[1281.8, 1098.0],[1274.5, 1098.0],[1272.0, 1101.0],[1281.0, 1098.8],[1284.2, 1098.8],[1286.8, 1097.5],[1292.5, 1091.8]] }, { p: [[1265.8, 1104.5],[1261.5, 1104.2],[1261.5, 1106.0],[1257.8, 1108.0],[1252.2, 1109.2],[1248.8, 1108.5],[1247.2, 1110.5],[1248.2, 1111.5],[1253.2, 1110.8],[1264.2, 1106.8]] }, { s: 0.6, p: [[1200.5, 1062.8],[1205.0, 1057.5],[1209.5, 1056.0],[1210.0, 1059.0],[1205.0, 1064.0],[1201.2, 1065.5]] }] },
    42: { tint: 0xff8c14, grow: 1.3, eyes: [{ p: [[1250.5, 1111.0],[1249.5, 1110.2],[1246.5, 1111.0],[1237.0, 1116.2],[1230.0, 1122.2],[1221.0, 1128.2],[1220.5, 1129.5],[1222.2, 1130.0],[1229.2, 1127.8],[1243.8, 1120.5],[1249.5, 1115.8]] }, { s: 0.6, p: [[1188.2, 1045.0],[1186.5, 1045.0],[1185.0, 1046.5],[1182.8, 1054.5],[1182.8, 1057.2],[1181.0, 1061.5],[1181.5, 1063.8],[1183.5, 1062.8],[1188.0, 1053.5],[1188.0, 1050.5],[1189.0, 1048.2]] }] },
    55: { tint: 0xff9a20, grow: 1.5, eyes: [{ p: [[1257.5, 1086.0],[1255.5, 1085.0],[1248.0, 1088.2],[1234.2, 1096.8],[1208.0, 1110.2],[1207.0, 1111.8],[1215.5, 1111.8],[1216.0, 1110.2],[1232.5, 1103.0],[1241.2, 1100.8],[1253.8, 1093.2],[1257.5, 1087.8]] }] },
  },
}

/** Halo: size in metres added around an eye, and strength. */
export const HALO = { room: { value: 1.25 }, power: { value: 1 } }

const vertexShader = `attribute vec3 way, spot; uniform float room; varying vec2 vUv, vC; varying float vS, vF, vHalo, vFlat;
void main() {
	vFlat = way.z; vUv = uv; vC = spot.xy; vHalo = step( 0.0001, spot.z ); vS = way.x;
	vec3 n = normalize( normalMatrix * normal ); vec4 at = modelViewMatrix * vec4( position, 1.0 ); float size = length( modelMatrix[ 0 ].xyz );
	vec3 eye = projectionMatrix[ 3 ][ 3 ] == 0.0 ? normalize( - at.xyz ) : vec3( 0.0, 0.0, 1.0 );
	vF = smoothstep( - 0.05, 0.4, dot( n, eye ) ); at.xy += spot.xy * spot.z * room * size;
	gl_Position = projectionMatrix * at; vec4 near = projectionMatrix * ( at + vec4( eye * way.y, 0.0 ) ); gl_Position.z = near.z / near.w * gl_Position.w; // a little toward the camera, so the relief of the helmet does not cut it; an arm or axe in front still hides it
}`
const fragmentShader = `uniform sampler2D map; uniform vec3 tint; uniform float power; varying vec2 vUv, vC; varying float vS, vF, vHalo, vFlat;
void main() {
	if ( vHalo > 0.5 ) { float d = dot( vC, vC ), a = exp( - d * 4.0 ) * ( 1.0 - smoothstep( 0.55, 1.0, d ) ) * vF; if ( vS < 0.0 ) { gl_FragColor = vec4( tint * 0.02, 1.0 ) * min( a * - vS * 1.3, 0.9 ); return; } a *= vS * power; gl_FragColor = vec4( tint * a, a * 0.45 ); return; }
	vec3 c = texture2D( map, vUv ).rgb; float l = max( c.r, max( c.g, c.b ) ) * 0.4 + dot( c, vec3( 0.2 ) ); if ( vFlat > 0.0 ) l = vFlat;
	gl_FragColor = vec4( mix( tint * mix( 0.7, 1.0, smoothstep( 0.05, 0.35, l ) ), vec3( 1.0 ), smoothstep( 0.2, 0.8, l ) * 0.85 ), 1.0 );
}`

const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
/** The part of convex polygon A that lies in triangle T. Points are [x, y, ...anything], the rest is interpolated. */
function clip(A, T) {
  if (cross(T[0], T[1], T[2]) < 0) T = [T[0], T[2], T[1]]
  for (let i = 0; i < 3 && A.length; i++) { const a = T[i], b = T[(i + 1) % 3], out = []; for (let k = 0; k < A.length; k++) { const p = A[k], q = A[(k + 1) % A.length], u = cross(a, b, p), v = cross(a, b, q); if (u >= 0) out.push(p); if (u >= 0 !== v >= 0) { const t = u / (u - v); out.push(p.map((x, j) => x + (q[j] - x) * t)) } } A = out }
  return A
}

/** geos = [{ geo, sheets }] surfaces of the helmet in body space and which of their material groups carry the front picture; gems = shapes that glow already and only need a halo. head = middle of the head. */
export function eyeMesh({ tint, lift = 0, grow = 1, dim = 1, dark = 0, eyes }, geos, gems, ears, sh, head) {
  const pos = [], nor = [], uv = [], way = [], spot = [], V = (x, y, z) => new THREE.Vector3(x, y, z), halos = []
  const halo = (at, n, r, s) => { s *= dim; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { halos.push([at, n, [x, y, r], s]) } }
  for (const { p: line, s = 1, ear } of eyes) {
    if (ear) { for (const g of ears) { g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(V(0, 0, 0)), side = Math.sign(c.x - head.x), r = (b.max.y - b.min.y) / 2 * ear, m = line.reduce((q, p) => [q[0] + p[0] / line.length, q[1] + p[1] / line.length], [0, 0]); c.x = (side > 0 ? b.max.x : b.min.x) + side * 0.002
      const at = line.map((p, i) => { const a = i / line.length * Math.PI * 2; return [c.x, c.y - Math.sin(a) * r, c.z - Math.cos(a) * r, ...p] }), mid = [c.x, c.y, c.z, ...m]
      at.forEach((p, i) => { for (const q of [mid, p, at[(i + 1) % at.length]]) { pos.push(q[0], q[1], q[2]); nor.push(side, 0, 0); uv.push(q[3] / sh.W, q[4] / sh.H); way.push(s, 0.02, 0); spot.push(0, 0, 0) } }); halo(c, V(side, 0, 0), r + 0.03, s) } continue }
    const mid = [0, 1].map((k) => (Math.min(...line.map((q) => q[k])) + Math.max(...line.map((q) => q[k]))) / 2), tris = THREE.ShapeUtils.triangulateShape(line.map((q) => new THREE.Vector2(...q)), []).map((t) => t.map((i) => line[i])), box = [0, 1].map((k) => [Math.min(...line.map((q) => q[k])), Math.max(...line.map((q) => q[k]))])
    for (const { geo, sheets } of geos) {
      const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index, found = []; if (!U) continue
      for (const g of geo.groups.length ? geo.groups : [{ start: 0, count: (I || P).count, materialIndex: 0 }]) if (sheets.includes(g.materialIndex)) for (let i = g.start; i < g.start + g.count; i += 3) {
        const T = [0, 1, 2].map((k) => { const v = I ? I.getX(i + k) : i + k; return [U.getX(v) * sh.W, U.getY(v) * sh.H, P.getX(v), P.getY(v), P.getZ(v)] })
        if ([0, 1].some((k) => Math.max(T[0][k], T[1][k], T[2][k]) < box[k][0] || Math.min(T[0][k], T[1][k], T[2][k]) > box[k][1])) continue
        const v = T.map((q) => V(q[2], q[3], q[4])), n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize(), out = v[0].clone().sub(head).setY(0).normalize(); if (n.dot(out) < 0.1) continue
        for (const t of tris) { const c = clip(T, t); if (c.length > 2) found.push({ c, n }) }
      }
      if (!found.length) continue
      const sum = V(0, 0, 0), all = V(0, 0, 0); let area = 0; const pieces = found.map(({ c, n }) => { const w = c.map((q) => V(q[2], q[3], q[4])); let a = 0; const m = V(0, 0, 0); for (let k = 1; k < w.length - 1; k++) a += w[k].clone().sub(w[0]).cross(w[k + 1].clone().sub(w[0])).length() / 2; for (const q of w) m.addScaledVector(q, 1 / w.length); all.addScaledVector(n, a); sum.addScaledVector(m, a); area += a; return { c, w, n, m, a } }).filter((q) => q.a > 1e-9)
      if (area < 1e-6) continue; const at = sum.multiplyScalar(1 / area), face = all.normalize(), move = (v, n) => v.clone().sub(at).multiplyScalar(grow).add(at).addScaledVector(n, 0.002).add(V(0, 0, lift))
      for (const { c, w, n } of pieces) for (let k = 1; k < w.length - 1; k++) for (const j of [0, k, k + 1]) { const q = move(w[j], face); pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); uv.push(c[j][0] / sh.W, c[j][1] / sh.H); way.push(s, 0.02, 0); spot.push(0, 0, 0) }
      // halos along the longest direction of the eye
      const far = (o) => pieces.flatMap((q) => q.w).reduce((m, q) => q.distanceTo(o) > m.distanceTo(o) ? q : m), a = far(at), b = far(a), long = a.distanceTo(b), thick = Math.max(0.006, area / Math.max(long, 1e-3)), r = (thick * 1.6 + 0.028) * (0.6 + 0.4 * s) * Math.sqrt(grow), n = Math.min(7, Math.max(1, Math.round(long / (r * 0.75))))
      for (let i = 0; i < n; i++) { const e = n === 1 ? at : a.clone().lerp(b, (i + 0.5) / n), o = V(0, 0, 0); let sumW = 0; for (const q of pieces) { const k = q.a / (q.m.distanceToSquared(e) + 1e-5); o.addScaledVector(q.m, k); sumW += k } const c = move(o.multiplyScalar(1 / sumW), face); if (dark) halos.unshift(...[[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].map((q) => [c, face, [...q, r * 0.8], -dark])); halo(c, face, r, s * (n > 1 ? 0.62 : 1)) }
    }
  }
  for (const g of gems) { g.computeBoundingSphere(); const c = g.boundingSphere.center.clone(), n = V(0, 0, 0), N = g.attributes.normal; for (let i = 0; i < N.count; i++) n.add(V(N.getX(i), N.getY(i), N.getZ(i))); n.normalize(); halo(c, n, g.boundingSphere.radius * 1.3 + 0.035, 1)
    const P = g.attributes.position, I = g.index; for (let i = 0; i < I.count; i++) { const v = I.getX(i); pos.push(P.getX(v), P.getY(v), P.getZ(v)); nor.push(n.x, n.y, n.z); uv.push(0, 0); way.push(1, 0.01, 0.25 + 0.5 * Math.max(0, 1 - V(P.getX(v), P.getY(v), P.getZ(v)).distanceTo(c) / g.boundingSphere.radius * 1.3)); spot.push(0, 0, 0) } }
  const core = pos.length / 3; for (const [at, n, c, s] of halos) { pos.push(at.x, at.y, at.z); nor.push(n.x, n.y, n.z); uv.push(0, 0); way.push(s, 0.07, 0); spot.push(...c) }
  if (!pos.length) return null
  const g = new THREE.BufferGeometry(), put = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); put('position', pos, 3); put('normal', nor, 3); put('uv', uv, 2); put('way', way, 3); put('spot', spot, 3); const all = [...Array(pos.length / 3).keys()]; g.setIndex([...all.slice(core), ...all.slice(0, core)]) // halos first, the bright shape on top
  const c = new THREE.Color().setHex(tint, THREE.LinearSRGBColorSpace) // written to the screen as it is
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: sh.mat.map }, tint: { value: c }, ...HALO }, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor })
  const m = new THREE.Mesh(g, mat); m.name = 'eyes'; m.renderOrder = 2; m.frustumCulled = false; return m
}
