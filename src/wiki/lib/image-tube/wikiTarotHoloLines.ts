// @ts-nocheck
const HOLO_VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const HOLO_FRAGMENT = /* glsl */ `
uniform sampler2D uLineMap;
uniform float uHue;
uniform float uShift;
uniform float uStrength;
varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

vec3 hue2rgb(float h) {
  vec3 k = vec3(1.0, 2.0 / 3.0, 1.0 / 3.0);
  vec3 p = abs(fract(vec3(h) + k) * 6.0 - 3.0);
  return clamp(p - 1.0, 0.0, 1.0);
}

void main() {
  vec4 tex = texture2D(uLineMap, vUv);
  float line = max(tex.r, max(tex.g, tex.b));
  line = smoothstep(0.05, 0.52, line);

  float fresnel = pow(1.0 - abs(dot(normalize(vWorldNormal), normalize(vViewDir))), 2.2);
  float holoT = fract(uHue + uShift * 0.85 + fresnel * 0.55 + vUv.x * 0.35 + vUv.y * 0.12);
  vec3 holo = hue2rgb(holoT) * (0.75 + fresnel * 0.55);

  float alpha = line * uStrength * (0.65 + fresnel * 0.45);
  gl_FragColor = vec4(holo, alpha);
}
`;

/**
 * @param {typeof import('three')} T
 * @param {import('three').Texture} lineMap
 * @param {number} texIndex
 */
export function createHoloLineMaterial(T, lineMap, texIndex, options = {}) {
  const concealed = !!options.concealed;
  const mat = new T.ShaderMaterial({
    vertexShader: HOLO_VERTEX,
    fragmentShader: HOLO_FRAGMENT,
    uniforms: {
      uLineMap: { value: lineMap },
      uHue: { value: texIndex * 0.083 },
      uShift: { value: 0 },
      uStrength: { value: concealed ? 0.38 : 0.92 }
    },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    toneMapped: false
  });
  mat.userData.texIndex = texIndex;
  mat.userData.concealed = concealed;
  return mat;
}

/**
 * @param {import('three').ShaderMaterial} mat
 * @param {number} tubeAngle
 * @param {number} time
 * @param {number} faceCam
 */
export function updateHoloLineMaterial(mat, tubeAngle, time, faceCam) {
  if (!mat.uniforms) return;
  const idx = mat.userData.texIndex ?? 0;
  mat.uniforms.uHue.value = idx * 0.083 + tubeAngle * 0.12;
  mat.uniforms.uShift.value = time * 0.14 + idx * 0.31;
  mat.uniforms.uStrength.value = 0.72 + faceCam * 0.35;
}
