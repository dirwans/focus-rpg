/* Depth look for the 3D heroes in combat: the same sets and colours, but the light reads as form. Off until a page asks for it.
 *   const look = depthLook(M, lights)      M = what mecha() returned, lights = { key, rim, cool }
 *   look.on = true                         switches at once, back to the old look too
 *   look.update(scene, mirror)             right before R.render(scene, camera); mirror = the picture is drawn mirrored
 *   lines.paint = look.paint()             lines of seams.js in the thin version, with soft shadow between the plates and lit edges (null = the old lines)
 * What it changes: calmer texture (its colours stay), more metal with sharp highlights, one lit and one shaded side over the whole body, a rim of light, thin lines, wide contact shadow. */
import * as THREE from 'three'

/** Everything that can be tuned by eye. */
export const DEPTH = {
  calm: { value: 0.8 }, soft: { value: 3.6 }, rich: { value: 1.55 }, // how far the busy texture is blended into its own blurred version, and how blurred that is (mip levels), how much of the colour the mixing takes away is given back
  lift: { value: 1.15 }, keep: { value: 0.45 }, lamp: { value: 1.4 }, arms: 0.3,                                      // brightness of its light parts; how much a strong contrast is calmed; strength of the lamps; weapons are calmed only this much of it, their dark metal and lights carry the design
  dark: { value: new THREE.Color(0.18, 0.18, 0.36) }, lit: { value: new THREE.Color(1.6, 1.5, 1.36) }, // shaded side, lit side
  shine: { value: 1.8 }, edge: { value: 1.1 }, edgeColor: { value: new THREE.Color(0.75, 1, 0.86) }, // sharp highlight, rim
  metal: 0.45, rough: 0.28, bump: 0.35, env: 1,
}
const own = { depthOn: { value: 0 }, toSun: { value: new THREE.Vector3() }, side: { value: 1 } }

const HEAD = `uniform float depthOn, calm, soft, rich, lift, keep, lamp, white, gain, shine, edge, side; uniform vec3 dark, lit, edgeColor, toSun;
#include <common>`
const MAP = `#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	if ( depthOn > 0.5 ) {
		const vec3 grey = vec3( 0.21, 0.72, 0.07 ); vec3 c = sampledDiffuseColor.rgb, b = texture2D( map, vMapUv, soft ).rgb; float full = min( calm * 2.0, 1.0 );
		c = mix( c, b, calm * mix( 1.0, keep, smoothstep( 0.12, 0.5, distance( sqrt( c ), sqrt( b ) ) ) ) ); // speckles go, large dark and coloured panels stay
		float l = dot( c, grey ); c = max( mix( vec3( l ), c, mix( 1.0, rich, full ) ), 0.0 ); sampledDiffuseColor.rgb = c * mix( 1.0, mix( 0.8, lift, smoothstep( 0.02, 0.3, l ) ), full );
	}
	diffuseColor *= sampledDiffuseColor;
#endif`
const FORM = `if ( depthOn > 0.5 ) {
	vec3 V = normalize( vViewPosition ), body = normalize( vec3( - vViewPosition.x / 0.5, 0.25, 0.75 ) );
	float turn = dot( normal, toSun ), all = dot( body, toSun ), form = smoothstep( - 0.25, 0.85, turn * 0.72 + all * 0.42 );
	float gloss = smoothstep( 0.94, 0.985, dot( normal, normalize( toSun + V ) ) ) * smoothstep( 0.1, 0.5, turn );
	float back = pow( 1.0 - saturate( dot( normal, V ) ), 3.0 ) * smoothstep( - 0.1, 0.7, dot( normal, normalize( vec3( side * 0.8, 0.45, - 0.35 ) ) ) );
	outgoingLight = ( outgoingLight - totalEmissiveRadiance ) * mix( dark, lit * gain, form ) + totalEmissiveRadiance * lamp;
	outgoingLight += gloss * shine * ( diffuseColor.rgb * 0.75 + 0.12 * white ) + back * edge * mix( vec3( 1.0 ), edgeColor, white ) * ( diffuseColor.rgb * 0.7 + 0.18 * white );
}
#include <opaque_fragment>`

const known = new WeakMap()
/** Adds the light of this look to a material. With depthOn = 0 the material draws exactly as before. */
function patch(m, arm) {
  const blood = m.isMeshPhysicalMaterial && m.metalness === 0, white = { value: blood ? 0.15 : 1 }, gain = { value: blood ? 0.72 : 1 } // Set 55 stays blood red and black: no white shine on it
  const mine = { get value() { return DEPTH.calm.value * (arm ? DEPTH.arms : 1) } }
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.call(m), was = { metalness: m.metalness, roughness: m.roughness, bumpScale: m.bumpScale, envMapIntensity: m.envMapIntensity }
  m.onBeforeCompile = function (s, r) { before.call(this, s, r); Object.assign(s.uniforms, own, { calm: mine, white, gain, lift: DEPTH.lift, keep: DEPTH.keep, lamp: DEPTH.lamp, soft: DEPTH.soft, rich: DEPTH.rich, dark: DEPTH.dark, lit: DEPTH.lit, shine: DEPTH.shine, edge: DEPTH.edge, edgeColor: DEPTH.edgeColor }); s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD).replace('#include <map_fragment>', MAP).replace('#include <opaque_fragment>', FORM) }
  m.customProgramCacheKey = () => key + '|depth'; m.needsUpdate = true; known.set(m, was); return was
}
function values(m, was, on) {
  if (!on) return Object.assign(m, was); const black = m.isMeshPhysicalMaterial && was.metalness === 0 // the blood and black Set 55: black stays black
  m.metalness = black ? 0.35 : Math.max(was.metalness, DEPTH.metal); m.roughness = Math.min(was.roughness, DEPTH.rough); m.bumpScale = was.bumpScale * DEPTH.bump; m.envMapIntensity = was.envMapIntensity * DEPTH.env * (black ? 0.45 : 1)
}

const D = Array.from({ length: 16 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 16), a = i * 2.39996; return `vec2( ${(r * Math.cos(a)).toFixed(4)}, ${(r * Math.sin(a)).toFixed(4)} )` }).join(', ')
export const LINES = { outer: { value: 1.25 }, seam: { value: 1 }, ink: { value: 0.72 }, room: { value: 0.075 }, shade: { value: 0.68 }, glint: { value: 0.5 }, line: { value: new THREE.Color().setRGB(0.012, 0.007, 0.024) }, glow: { value: new THREE.Color(1, 0.95, 0.84) } }
const painter = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  uniforms: { ids: { value: null }, deep: { value: null }, px: { value: new THREE.Vector2() }, scale: { value: 1 }, near: { value: 1 }, far: { value: 10 }, perMetre: { value: 180 }, side: own.side, ...LINES },
  vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
  fragmentShader: `uniform sampler2D ids, deep; uniform vec2 px; uniform float scale, near, far, outer, seam, ink, room, shade, glint, perMetre, side; uniform vec3 line, glow; varying vec2 u;
const vec2 D[ 16 ] = vec2[ 16 ]( ${D} );
float metres( vec2 p ) { return near * far / ( far - textureLod( deep, p, 0.0 ).r * ( far - near ) ); }
float other( vec4 a, vec4 b ) { return b.a > 0.5 && abs( a.r - b.r ) + abs( a.g - b.g ) > 0.002 ? 1.0 : 0.0; }
vec3 screen( vec3 c ) { return sRGBTransferOETF( vec4( c, 1.0 ) ).rgb; }
void main() {
	vec4 me = textureLod( ids, u, 0.0 ); float n = 0.0;
	if ( me.a < 0.5 ) { // beside the hero: a thin outline
		float w = max( outer * scale, 1.0 ); for ( int i = 0; i < 16; i ++ ) n += step( 0.5, textureLod( ids, u + D[ i ] * w * px, 0.0 ).a ); if ( n < 0.5 ) discard;
		float o = smoothstep( 0.0, 0.3, n / 16.0 ) * 0.9; gl_FragColor = vec4( screen( line ) * o, o ); return;
	}
	float z = metres( u ), a = 0.0, dark = 0.0, wide = room * perMetre, r = max( seam * scale, 0.9 );
	// wide soft shadow of the pieces lying in front, a little more from the side of the sun
	vec2 sun = vec2( - 0.55 * side, 0.6 );
	for ( int i = 0; i < 16; i ++ ) { vec2 q = D[ i ] * 0.8 + sun * 0.45, p = u + q * wide * px; float d = z - metres( p ); dark += smoothstep( 0.004, 0.035, d ) * ( 1.0 - smoothstep( 0.22, 0.5, d ) ) * step( 0.5, textureLod( ids, p, 0.0 ).a ); }
	a = shade * smoothstep( 0.0, 0.85, dark / 16.0 );
	// thin line on the lower piece
	for ( int i = 0; i < 6; i ++ ) { float t = float( i ) * 1.0472 + 0.3; vec2 p = u + vec2( cos( t ), sin( t ) ) * r * px; n = max( n, other( me, textureLod( ids, p, 0.0 ) ) * smoothstep( - 0.004, 0.006, z - metres( p ) ) ); }
	a = max( a, n * ink * mix( 0.45, 1.0, me.b ) );
	// the edge that faces the sun catches light
	vec2 e = u + normalize( sun ) * max( 1.3 * scale, 1.2 ) * px; vec4 t = textureLod( ids, e, 0.0 );
	float hi = ( t.a < 0.5 ? 1.0 : other( me, t ) * smoothstep( 0.012, 0.05, metres( e ) - z ) ) * glint * ( 1.0 - n ) * ( 1.0 - a ) * mix( 0.4, 1.0, me.b );
	gl_FragColor = vec4( screen( line ) * a + screen( glow ) * hi * 0.75, a + hi * 0.35 );
}` })

export function depthLook(M, lights) {
  let on = false, tick = 0, sig, paint = null; const mine = new Map()
  const armed = (o) => { for (let q = o; q; q = q.parent) if (q.gun) return true; return false }
  const scan = (root) => root.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial && !mine.has(m) && !(m.transparent && !m.depthWrite)) { mine.set(m, known.get(m) || patch(m, armed(o))); values(m, mine.get(m), on) } })
  return {
    get on() { return on }, set on(v) { if (v === on) return; on = v; for (const [m, was] of mine) values(m, was, on) },
    retune() { for (const [m, was] of mine) values(m, was, on) },
    paint() { return on ? paint ||= painter() : null },
    update(root, mirror, gear) {
      own.depthOn.value = on ? 1 : 0; if (!on) return; if (gear !== sig || ++tick % 90 === 0) { sig = gear; scan(root) }
      own.side.value = mirror ? -1 : 1
    },
    sun(cam) { own.toSun.value.copy(lights.key.position).normalize().transformDirection(cam.matrixWorldInverse) },
    materials: mine,
  }
}
