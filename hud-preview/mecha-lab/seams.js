/* Ink lines between the pieces of a dressed hero, drawn over the finished picture. Colours, light, materials and shadows of the hero stay exactly as they are. Off until a page asks for it.
 *   const lines = seams(M, R, merged)     M = what mecha() returned, R = the renderer that draws this hero, merged = what merge(M) returned (works without it, but then costs one more draw per part)
 *   lines.scale = 1.5                     pixels of the hero canvas per pixel on the screen, so a line keeps its width there
 *   lines.draw(scene, camera)             right after R.render(scene, camera)
 * How: every piece is drawn once more in a flat number of its own into a small picture nobody sees; where two numbers meet, a line belongs. So a seam is always closed, no facet gets a line, and any set works without hand work. */
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

/** Widths in pixels on the screen. */
export const SEAMS = {
  outer: { value: 2.7 }, seam: { value: 2.3 }, least: { value: 1.8 }, // outline around the hero, line between two pieces, and its smallest radius in pixels of the canvas
  shade: { value: 0.2 }, reach: { value: 4 },                         // the narrow shadow on the lower piece: strength (0 = none) and width
  line: { value: new THREE.Color().setRGB(0.006, 0.003, 0.014) },
}
const ROOM = 1024, OTHER = ROOM - 1 // numbers; the last one is for everything that is not a part of the gear

/** Picture of the numbers: r + g = number, b = how wide its seams are. */
function numbers(info) {
  const o = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, blending: THREE.NoBlending, uniforms: { info: { value: info }, own: { value: OTHER } },
    vertexShader: `uniform sampler2D info; uniform float own; flat varying vec3 vId;
#include <common>
#include <skinning_pars_vertex>
void main() {
	float n = own;
	#ifdef USE_SKINNING
	if ( own < 0.0 ) n = skinIndex.x;
	#endif
	vec4 a = texelFetch( info, ivec2( int( n + 0.5 ), 0 ), 0 ); vId = vec3( a.rg, a.b );
	#include <skinbase_vertex>
	#include <begin_vertex>
	#include <skinning_vertex>
	gl_Position = projectionMatrix * modelViewMatrix * vec4( transformed, 1.0 );
}`, fragmentShader: 'flat varying vec3 vId; void main() { gl_FragColor = vec4( vId, 1.0 ); }' })
  return o
}
/** 20 points spread evenly over a disc. */
const DISC = Array.from({ length: 20 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 20), a = i * 2.39996; return `vec2( ${(r * Math.cos(a)).toFixed(4)}, ${(r * Math.sin(a)).toFixed(4)} )` }).join(', ')
const overlay = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  uniforms: { ids: { value: null }, deep: { value: null }, px: { value: new THREE.Vector2() }, scale: { value: 1 }, near: { value: 1 }, far: { value: 10 }, ...SEAMS },
  vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
  fragmentShader: `uniform sampler2D ids, deep; uniform vec2 px; uniform float scale, near, far, outer, seam, least, shade, reach; uniform vec3 line; varying vec2 u;
const vec2 D[ 20 ] = vec2[ 20 ]( ${DISC} );
float metres( vec2 p ) { return near * far / ( far - textureLod( deep, p, 0.0 ).r * ( far - near ) ); }
bool other( vec4 a, vec4 b ) { return b.a > 0.5 && abs( a.r - b.r ) + abs( a.g - b.g ) > 0.002; }
void main() {
	vec4 me = textureLod( ids, u, 0.0 ); float n = 0.0;
	if ( me.a < 0.5 ) { // beside the hero: the outline
		float r = max( outer * scale, 1.6 ); for ( int i = 0; i < 20; i ++ ) n += step( 0.5, textureLod( ids, u + D[ i ] * r * px, 0.0 ).a ); if ( n < 0.5 ) discard;
		float a = smoothstep( 0.0, 0.16, n / 20.0 ); gl_FragColor = vec4( line, 1.0 );
		#include <colorspace_fragment>
		gl_FragColor = vec4( gl_FragColor.rgb * a, a ); return;
	}
	float r = max( seam * scale, least ), z = metres( u ), over = 0.0, small = me.b, m = 0.0; vec4 t;
	for ( int i = 0; i < 20; i ++ ) { vec2 p = u + D[ i ] * r * px; t = textureLod( ids, p, 0.0 ); if ( other( me, t ) ) { n += 1.0; over += clamp( ( z - metres( p ) ) / 0.012, - 1.0, 1.0 ); small = min( small, t.b ); } }
	float lower = n > 0.0 ? over / n : 0.0, from = mix( 0.3, 0.03, lower * 0.5 + 0.5 ) + ( 1.0 - small ) * 0.22, a = smoothstep( from, from + 0.15, n / 20.0 ); // the line lies mostly on the lower piece
	if ( shade > 0.0 && a < 1.0 ) { for ( int i = 0; i < 20; i += 2 ) { vec2 p = u + D[ i ] * reach * scale * px; t = textureLod( ids, p, 0.0 ); if ( other( me, t ) ) m += clamp( ( z - metres( p ) - 0.002 ) / 0.01, 0.0, 1.0 ); } a = max( a, shade * smoothstep( 0.0, 5.0, m ) ); }
	if ( a < 0.004 ) discard; gl_FragColor = vec4( line, 1.0 );
	#include <colorspace_fragment>
	gl_FragColor = vec4( gl_FragColor.rgb * a, a );
}` })

export function seams(M, R, merged) {
  const data = new Uint8Array(ROOM * 4), info = new THREE.DataTexture(data, ROOM, 1); info.minFilter = info.magFilter = THREE.NearestFilter
  const ids = numbers(info), over = overlay(), quad = new FullScreenQuad(over), view = new THREE.Vector2(), box = new THREE.Vector3(), rt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) })
  over.uniforms.ids.value = rt.texture; over.uniforms.deep.value = rt.depthTexture; let on = false; const seen = [], loose = new WeakMap(); let next = ROOM - 2
  const set = (i, width) => { const v = i + 1; data[i * 4] = v & 255; data[i * 4 + 1] = (v >> 8) * 64; data[i * 4 + 2] = Math.round(width * 255); data[i * 4 + 3] = 255; info.needsUpdate = true }
  const gun = (o) => { for (let q = o; q; q = q.parent) if (q.gun) return true; return false }
  /** Small pieces (finger joints, links behind the knee) get narrower seams, or they would fill up with ink. */
  const width = (m) => { if (gun(m)) return 0.45; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere.radius * m.getWorldScale(box).x; return THREE.MathUtils.clamp((s - 0.02) / 0.07, 0.2, 1) }
  const skip = (m) => { const a = Array.isArray(m) ? m[0] : m; return !a || a.transparent || a.depthWrite === false || a.wireframe || (a.side === THREE.BackSide && !a.map) }
  set(OTHER, 1)
  ids.onBeforeRender = (r, s, c, g, o) => { let v = OTHER; if (o.skeleton && o.skeleton === merged?.bones) v = -1; else if (!o.isSkinnedMesh) { v = loose.get(o); if (v === undefined) { loose.set(o, v = next); set(v, width(o)); if (--next < 600) next = ROOM - 2 } } if (ids.uniforms.own.value !== v) { ids.uniforms.own.value = v; ids.uniformsNeedUpdate = true } }
  const hidden = []; function hide(o) { if (!o.visible) return; if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && (!o.isMesh || skip(o.material) || (o.parent === merged?.root && !o.receiveShadow && o.castShadow))) { if (o.children.length) { hidden.push([o, o.layers.mask]); o.layers.mask = 0 } else { hidden.push([o, -1]); o.visible = false; return } } for (const c of o.children) hide(c) }
  return {
    get on() { return on }, set on(v) { on = v }, scale: 1, paint: null, uniforms: over.uniforms, target: rt, // paint = another material for the last step (depth-look.js), null = the lines above
    draw(scene, cam) {
      if (!on) return; R.getDrawingBufferSize(view); if (rt.width !== view.x || rt.height !== view.y) rt.setSize(view.x, view.y)
      if (merged) { const S = merged.bones.slots; for (let i = 0; i < S.length; i++) if (S[i] && seen[i] !== S[i]) { seen[i] = S[i]; set(i, width(S[i].mesh)) } }
      const was = R.getRenderTarget(), auto = R.shadowMap.autoUpdate, clear = R.autoClear, bg = scene.background, mat = scene.overrideMaterial; hidden.length = 0; hide(scene)
      R.shadowMap.autoUpdate = false; scene.background = null; scene.overrideMaterial = ids; R.autoClear = true; R.setRenderTarget(rt); R.render(scene, cam); scene.overrideMaterial = mat; scene.background = bg; for (const [o, l] of hidden) if (l === -1) o.visible = true; else o.layers.mask = l
      const last = this.paint || over, U = last.uniforms; quad.material = last; U.ids.value = rt.texture; U.deep.value = rt.depthTexture; U.px.value.set(1 / view.x, 1 / view.y); U.scale.value = this.scale; U.near.value = cam.near; U.far.value = cam.far; R.autoClear = false; R.setRenderTarget(was); quad.render(R); R.autoClear = clear; R.shadowMap.autoUpdate = auto
    },
    dispose() { rt.depthTexture.dispose(); rt.dispose(); info.dispose(); ids.dispose(); over.dispose(); quad.dispose() },
  }
}
