/* White hit flash for any three.js built-in material. Returns the uniform: set `.value` from 0 to 1. */
export function addFlash(material, uniform = { value: 0 }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFlash = uniform
    shader.fragmentShader = 'uniform float uFlash;\n' + shader.fragmentShader.replace('#include <colorspace_fragment>',
      '#include <colorspace_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), uFlash);')
  }
  material.customProgramCacheKey = () => 'enemy-flash'
  return uniform
}
