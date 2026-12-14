// Final look, applied after tone mapping (sRGB): a little contrast and saturation, an unsharp-mask
// sharpen so liveries and edges read crisply, and a soft vignette. Shared by every car and track.
import * as T from 'three'
export const GradeShader = {
  uniforms: {tDiffuse: {value: null}, texel: {value: new T.Vector2(1 / 1920, 1 / 1080)}, contrast: {value: 1.1}, saturation: {value: 1.2}, sharpen: {value: .35}, vignette: {value: .22}},
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 texel; uniform float contrast, saturation, sharpen, vignette; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 blur = (texture2D(tDiffuse, vUv + vec2(texel.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(texel.x, 0.)).rgb
                 + texture2D(tDiffuse, vUv + vec2(0., texel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., texel.y)).rgb) * .25;
      c += (c - blur) * sharpen;
      c = (c - .5) * contrast + .5 + .012;                                     // pivot on mid-grey, tiny lift
      float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, saturation);
      vec2 d = vUv - .5; c *= 1. - vignette * smoothstep(.35, .85, length(d * vec2(1.25, 1.)));
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    }`,
}
