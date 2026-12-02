// @ts-nocheck
/**
 * 世界线观测天文台背景：多世界线色带 + 塔罗轨道环 + 深空（非纯黑）
 * scrollPhase / pageProgress 驱动色相漂移；相位与颜色均做平滑过渡
 */

/** @typedef {{ top: number; mid: number; fog: number; accent: number }} WorldlinePalette */

/** 五层管 / 大阿卡纳气质 */
const WORLDLINE_PALETTES = [
  { top: 0xc9b8ff, mid: 0x1a0e2e, fog: 0x1e1238, accent: 0x9b7bff },
  { top: 0x8ec5ff, mid: 0x0c1428, fog: 0x101c32, accent: 0x5a9fd4 },
  { top: 0xf0d9a8, mid: 0x18120c, fog: 0x221a12, accent: 0xc9a85a },
  { top: 0xe8a0c8, mid: 0x1a0c14, fog: 0x241018, accent: 0xd478a8 },
  { top: 0xa8e8d0, mid: 0x0c1814, fog: 0x102018, accent: 0x6ac4a8 }
];

const SKY_VERTEX = /* glsl */ `
varying vec3 vWorldDir;
void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(worldPos.xyz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uPhase;
uniform float uScrollShift;
uniform vec3 uTintA;
uniform vec3 uTintB;
uniform vec3 uTintC;
varying vec3 vWorldDir;

vec3 cosineGradient(float x) {
  x = fract(x);
  return 0.52 + 0.48 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + x));
}

void main() {
  vec3 d = normalize(vWorldDir);
  float h = d.y * 0.5 + 0.5;

  float t = uPhase * 1.1 + uTime * 0.01;
  float scroll = uScrollShift;
  vec3 aurora = mix(uTintA, uTintB, 0.5 + 0.5 * sin(t * 6.28318 + d.y * 1.2 + scroll * 0.55));
  vec3 auroraB = mix(uTintB, uTintC, 0.5 + 0.5 * cos(t * 4.0 - d.x * 0.85 + d.z * 0.7 + scroll * 0.42));

  float band = 0.5 + 0.5 * sin(d.y * 4.8 + scroll * 0.9);
  float band2 = 0.5 + 0.5 * sin(d.x * 3.6 + d.z * 2.4 + scroll * 0.65 + t * 2.5);
  band = band * band * (3.0 - 2.0 * band);
  band2 = band2 * band2 * (3.0 - 2.0 * band2);

  vec3 zenith = mix(vec3(0.1, 0.06, 0.18), uTintA * 0.35, 0.45);
  vec3 horizon = mix(vec3(0.14, 0.1, 0.22), uTintB * 0.28, 0.4);
  vec3 ground = vec3(0.05, 0.04, 0.09);
  vec3 col = mix(ground, mix(horizon, zenith, smoothstep(0.12, 0.9, h)), smoothstep(0.0, 1.0, h));

  col += aurora * band * 0.26 * smoothstep(0.08, 0.95, h);
  col += auroraB * band2 * 0.17 * (1.0 - h * 0.3);
  col += cosineGradient(t + d.y * 0.06) * 0.04;

  float halo = exp(-abs(d.y + 0.08) * 4.8);
  col += mix(uTintA, uTintC, 0.5) * halo * 0.28;

  float vign = smoothstep(1.2, 0.35, length(d.xz) * 0.55 + 0.45);
  col *= mix(0.9, 1.0, vign);

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * @param {number} t
 */
function smootherstep01(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * @param {number} hex
 * @returns {[number, number, number]}
 */
function hexToRgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

/**
 * @param {number} r
 * @param {number} g
 * @param {number} b
 * @returns {number}
 */
function rgbToHex(r, g, b) {
  return ((Math.round(r) & 255) << 16) | ((Math.round(g) & 255) << 8) | (Math.round(b) & 255);
}

/**
 * @param {number} r
 * @param {number} g
 * @param {number} b
 * @returns {[number, number, number]}
 */
function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h * 360, s, l];
}

/**
 * @param {number} h
 * @param {number} s
 * @param {number} l
 * @returns {[number, number, number]}
 */
function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

/**
 * @param {number} a
 * @param {number} b
 * @param {number} t
 */
function lerpColorHsl(a, b, t) {
  const tt = smootherstep01(t);
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const [ah, as, al] = rgbToHsl(ar, ag, ab);
  const [bh, bs, bl] = rgbToHsl(br, bg, bb);
  let dh = bh - ah;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  const h = ah + dh * tt;
  const s = as + (bs - as) * tt;
  const l = al + (bl - al) * tt;
  const [r, g, bch] = hslToRgb(h, s, l);
  return rgbToHex(r, g, bch);
}

/**
 * @param {number} current
 * @param {number} target
 * @param {number} dt
 * @param {number} [lambda=5]
 */
function advancePhase(current, target, dt, lambda = 5) {
  let delta = target - current;
  delta = ((delta + 0.5) % 1 + 1) % 1 - 0.5;
  const next = current + delta * (1 - Math.exp(-lambda * dt));
  return ((next % 1) + 1) % 1;
}

/**
 * @param {number} phase01
 * @returns {WorldlinePalette}
 */
export function getWorldlinePalette(phase01) {
  const n = WORLDLINE_PALETTES.length;
  const f = (((phase01 % 1) + 1) % 1) * n;
  const i = Math.floor(f) % n;
  const j = (i + 1) % n;
  const t = f - Math.floor(f);
  const a = WORLDLINE_PALETTES[i];
  const b = WORLDLINE_PALETTES[j];
  return {
    top: lerpColorHsl(a.top, b.top, t),
    mid: lerpColorHsl(a.mid, b.mid, t),
    fog: lerpColorHsl(a.fog, b.fog, t),
    accent: lerpColorHsl(a.accent, b.accent, t)
  };
}

/**
 * @param {typeof import('three')} T
 */
function buildStarfield(T) {
  const count = 420;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 28 + Math.random() * 14;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.65 + 2;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(positions, 3));
  const mat = new T.PointsMaterial({
    color: 0xe8e4ff,
    size: 0.06,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  const points = new T.Points(geo, mat);
  points.renderOrder = -900;
  return points;
}

/**
 * @param {typeof import('three')} T
 * @param {import('three').Scene} scene
 * @param {{ hemi: import('three').HemisphereLight; rim: import('three').DirectionalLight; fill: import('three').PointLight }} lights
 */
export function buildCosmosBackground(T, scene, lights) {
  const root = new T.Group();
  root.name = "wikiTubeCosmos";

  const skyMat = new T.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uScrollShift: { value: 0 },
      uTintA: { value: new T.Color(0x9b7bff) },
      uTintB: { value: new T.Color(0x5a9fd4) },
      uTintC: { value: new T.Color(0xc9a85a) }
    },
    side: T.BackSide,
    depthWrite: false,
    fog: false
  });
  const sky = new T.Mesh(new T.SphereGeometry(48, 40, 28), skyMat);
  sky.renderOrder = -1000;
  root.add(sky);

  const stars = buildStarfield(T);
  root.add(stars);

  const ringGroup = new T.Group();
  const ringConfigs = [
    { radius: 4.35, tube: 0.012, tilt: 0, speed: 0.06, opacity: 0.22 },
    { radius: 5.1, tube: 0.008, tilt: 0.12, speed: -0.04, opacity: 0.14 },
    { radius: 6.2, tube: 0.006, tilt: -0.08, speed: 0.03, opacity: 0.1 }
  ];
  /** @type {import('three').Mesh[]} */
  const rings = [];
  ringConfigs.forEach((cfg, i) => {
    const mat = new T.MeshBasicMaterial({
      color: WORLDLINE_PALETTES[i % WORLDLINE_PALETTES.length].accent,
      transparent: true,
      opacity: cfg.opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide
    });
    const ring = new T.Mesh(new T.TorusGeometry(cfg.radius, cfg.tube, 8, 96), mat);
    ring.rotation.x = Math.PI / 2 + cfg.tilt;
    ring.userData.orbitSpeed = cfg.speed;
    ring.renderOrder = -800;
    rings.push(ring);
    ringGroup.add(ring);
  });
  root.add(ringGroup);

  const bgColor = new T.Color(WORLDLINE_PALETTES[0].mid);
  const fogColor = new T.Color(WORLDLINE_PALETTES[0].fog);
  const hemiTop = new T.Color(WORLDLINE_PALETTES[0].top);
  const hemiGround = new T.Color(WORLDLINE_PALETTES[0].mid);
  const rimColor = new T.Color(WORLDLINE_PALETTES[0].accent);
  const fillColor = new T.Color(WORLDLINE_PALETTES[0].top);

  scene.fog = new T.FogExp2(fogColor.getHex(), 0.048);
  scene.background = bgColor.clone();

  let timeAcc = 0;
  let smoothPhase = 0;
  let smoothScrollShift = 0;
  let smoothScrollY = 0;
  let smoothParallaxY = 0;
  let smoothTubeInfluence = 0;
  /** @type {WorldlinePalette} */
  let displayPalette = getWorldlinePalette(0);

  const SCROLL_PHASE_GAIN = 1.55;
  const SCROLL_SHIFT_RATE = 0.48;

  const colorLerpK = 4.2;
  const phaseLerpK = 5.5;
  const scrollLerpK = 4.8;
  const parallaxLerpK = 4.2;

  /**
   * @param {import('three').Color} current
   * @param {number} targetHex
   * @param {number} dt
   */
  function lerpColorObj(current, targetHex, dt) {
    current.lerp(new T.Color(targetHex), 1 - Math.exp(-colorLerpK * dt));
  }

  return {
    group: root,
    getPalette: () => displayPalette,
    /**
     * @param {{
       *   scrollPhase: number;
       *   pageProgress: number;
     *   scrollY?: number;
     *   tubeAngle: number;
     *   dt: number;
     *   revealPulse?: number;
     * }} state
     */
    update(state) {
      const scrollMix = state.scrollPhase * 0.72 + state.pageProgress * 0.28;
      const targetPhase = (((scrollMix * SCROLL_PHASE_GAIN) % 1) + 1) % 1;
      const rawScrollY = state.scrollY ?? 0;

      smoothPhase = advancePhase(smoothPhase, targetPhase, state.dt, phaseLerpK);
      smoothScrollY += (rawScrollY - smoothScrollY) * (1 - Math.exp(-scrollLerpK * state.dt));
      smoothScrollShift +=
        (smoothScrollY * SCROLL_SHIFT_RATE - smoothScrollShift) *
        (1 - Math.exp(-scrollLerpK * state.dt));
      smoothParallaxY +=
        (rawScrollY * 0.11 - smoothParallaxY) * (1 - Math.exp(-parallaxLerpK * state.dt));

      const tubeTarget = state.tubeAngle * 0.006;
      smoothTubeInfluence +=
        (tubeTarget - smoothTubeInfluence) * (1 - Math.exp(-3.2 * state.dt));

      timeAcc += state.dt;
      skyMat.uniforms.uTime.value = timeAcc;
      skyMat.uniforms.uPhase.value = smoothPhase + smoothTubeInfluence;
      const revealPulse = state.revealPulse ?? 0;
      skyMat.uniforms.uScrollShift.value =
        smoothScrollShift + revealPulse * 0.42 * Math.sin(revealPulse * Math.PI);

      displayPalette = getWorldlinePalette(smoothPhase);
      const pal = displayPalette;

      const tintA = new T.Color(pal.accent);
      const tintB = new T.Color(pal.top);
      const tintC = new T.Color(pal.fog);
      skyMat.uniforms.uTintA.value.lerp(tintA, 1 - Math.exp(-colorLerpK * state.dt));
      skyMat.uniforms.uTintB.value.lerp(tintB, 1 - Math.exp(-colorLerpK * state.dt));
      skyMat.uniforms.uTintC.value.lerp(tintC, 1 - Math.exp(-colorLerpK * state.dt));

      lerpColorObj(bgColor, pal.mid, state.dt);
      lerpColorObj(fogColor, pal.fog, state.dt);
      lerpColorObj(hemiTop, pal.top, state.dt);
      lerpColorObj(hemiGround, pal.mid, state.dt);
      lerpColorObj(rimColor, pal.accent, state.dt);
      lerpColorObj(fillColor, pal.top, state.dt);

      if (scene.fog) scene.fog.color.copy(fogColor);
      if (scene.background) scene.background.copy(bgColor);

      lights.hemi.color.copy(hemiTop);
      lights.hemi.groundColor.copy(hemiGround);
      lights.hemi.intensity = 0.62;
      lights.rim.color.copy(rimColor);
      lights.fill.color.copy(fillColor);

      const ringScale = 1 + revealPulse * 0.07;
      ringGroup.scale.setScalar(ringScale);
      ringGroup.position.y = smoothParallaxY;
      ringGroup.rotation.y = state.tubeAngle * 0.12 + revealPulse * 0.18;
      rings.forEach((ring, i) => {
        ring.rotation.z += (ring.userData.orbitSpeed || 0) * state.dt * (1 + revealPulse * 0.35);
        ring.position.y = 0;
        const rp = smoothPhaseOnRing(smoothPhase, i * 0.21);
        const pc = getWorldlinePalette(rp);
        const ringCol = /** @type {import('three').MeshBasicMaterial} */ (ring.material).color;
        ringCol.lerp(new T.Color(pc.accent), 1 - Math.exp(-colorLerpK * state.dt));
      });

      return smoothPhase;
    },
    dispose() {
      sky.geometry.dispose();
      skyMat.dispose();
      stars.geometry.dispose();
      stars.material.dispose();
      rings.forEach((r) => {
        r.geometry.dispose();
        r.material.dispose();
      });
    }
  };
}

/**
 * @param {number} phase
 * @param {number} offset
 */
function smoothPhaseOnRing(phase, offset) {
  return (((phase + offset) % 1) + 1) % 1;
}
