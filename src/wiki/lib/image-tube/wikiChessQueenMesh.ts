// @ts-nocheck
import { applyChromaticMirrorShader } from './wikiQueenMirrorShader'

/** 写入深度，避免被卡牌错误盖住 */
const QUEEN_RENDER_ORDER = 100;
const HALO_RENDER_ORDER = 99;

const VISUAL_CENTER_BIAS = 0.11;

/** 略增高，下半段在轮廓中占比更大 */
const PROFILE_HEIGHT = 1.74;

/** 整体收细 */
const BODY_SLIM = 0.86;
/** 王冠杯身略窄于传统比例，锯齿缘单独控制 */
const CROWN_SLIM = 0.84;

/**
 * @param {number} r
 */
function sr(r) {
  return r * BODY_SLIM;
}

/**
 * 珍珠铬 + 虹彩
 * @param {typeof import('three')} T
 */
export function createMirrorQueenMaterial(T) {
  const mirror = new T.MeshPhysicalMaterial({
    color: 0xf0ecff,
    metalness: 1,
    roughness: 0.028,
    envMapIntensity: 2.85,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    reflectivity: 1,
    ior: 1.85,
    specularIntensity: 1.6,
    specularColor: 0xe8d8ff,
    iridescence: 1,
    iridescenceIOR: 1.15,
    iridescenceThicknessRange: [120, 420],
    sheen: 0.85,
    sheenRoughness: 0.18,
    sheenColor: 0xc9b8ff,
    emissive: 0x3a2868,
    emissiveIntensity: 0.42,
    side: T.FrontSide,
    depthTest: true,
    depthWrite: true
  });
  applyChromaticMirrorShader(mirror);
  return mirror;
}

export function updateQueenTarotPresence(material, accentHex, phase01, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.8 + phase01 * 6.283);
  material.emissive.setHex(accentHex);
  material.emissiveIntensity = 0.32 + pulse * 0.22;
  material.sheenColor.setHex(accentHex);
  material.specularColor.setHex(accentHex);
  material.envMapIntensity = 2.75 + pulse * 0.35;
  material.iridescenceThicknessRange = [100 + pulse * 80, 380 + pulse * 120];

  const sh = material.userData.queenShader;
  if (sh?.uniforms?.rimColor) sh.uniforms.rimColor.value.setHex(accentHex);
  if (sh?.uniforms?.envBoost) sh.uniforms.envBoost.value = 1.45 + pulse * 0.25;
}

/**
 * 细长 Staunton；上半：单领圈 → 细颈 → 杯形王冠 → 缘齿 → 内收圆顶（参考标准后）
 * @param {typeof import('three')} T
 */
function buildStauntonProfile(T) {
  const p = (r, y) => new T.Vector2(r, y);
  const h = PROFILE_HEIGHT;
  const cr = (r) => r * CROWN_SLIM;

  /** @type {[number, number][]} */
  const pts = [
    [0, 0],
    [sr(0.4), 0],
    [sr(0.42), 0.02],
    [sr(0.38), 0.05],
    [sr(0.31), 0.11],
    [sr(0.25), 0.19],
    [sr(0.21), 0.28],
    [sr(0.19), 0.36],
    [sr(0.18), 0.43],
    [sr(0.19), 0.5],
    [sr(0.2), 0.56],
    [sr(0.19), 0.575],
    [sr(0.26), 0.592],
    [sr(0.28), 0.604],
    [sr(0.21), 0.618],
    [sr(0.17), 0.632],
    [cr(0.158), 0.646],
    [cr(0.172), 0.664],
    [cr(0.192), 0.682],
    [cr(0.212), 0.7],
    [cr(0.228), 0.718],
    [cr(0.24), 0.736],
    [cr(0.248), 0.754],
    [cr(0.254), 0.772]
  ];

  const rimY0 = 0.772;
  const rimY1 = 0.802;
  const rimR = cr(0.262);
  const crenels = 8;
  const rimSteps = crenels * 4;
  for (let i = 0; i <= rimSteps; i++) {
    const t = i / rimSteps;
    const y = rimY0 + t * (rimY1 - rimY0);
    const wave = Math.sin(t * Math.PI * crenels * 2);
    const r = rimR + Math.abs(wave) * cr(0.012);
    pts.push([r, y]);
  }

  const domeTop = 0.918;
  pts.push(
    [rimR * 0.9, 0.808],
    [cr(0.21), 0.828],
    [cr(0.155), 0.85],
    [cr(0.11), 0.872],
    [cr(0.072), 0.892],
    [cr(0.048), 0.906],
    [cr(0.032), domeTop - 0.006],
    [0, domeTop]
  );

  const points = pts.map(([r, y]) => p(r, y * h));
  return {
    points,
    finialY: domeTop * h + 0.016,
    finialR: 0.034
  };
}

function addTarotHalos(T, root) {
  const configs = [
    { y: -0.42, radius: 0.46, tube: 0.008, speed: 0.35 },
    { y: -0.02, radius: 0.32, tube: 0.009, speed: -0.5 },
    { y: 0.58, radius: 0.16, tube: 0.005, speed: 0.55 }
  ];

  configs.forEach((cfg) => {
    const mat = new T.MeshBasicMaterial({
      color: 0xc9b8ff,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide
    });
    const ring = new T.Mesh(new T.TorusGeometry(cfg.radius, cfg.tube, 10, 80), mat);
    ring.position.y = cfg.y;
    ring.rotation.x = Math.PI / 2;
    ring.userData.haloSpeed = cfg.speed;
    ring.renderOrder = HALO_RENDER_ORDER;
    ring.name = "queenHalo";
    root.add(ring);
  });
}

export function applyQueenRenderOrder(root) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.name === "queenHalo") return;
    obj.renderOrder = QUEEN_RENDER_ORDER;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m) return;
      m.depthTest = true;
      m.depthWrite = true;
    });
  });
}

export function animateQueenHalos(root, dt, time = 0) {
  root.traverse((obj) => {
    if (obj.name !== "queenHalo" || !obj.userData.haloSpeed) return;
    obj.rotation.z += obj.userData.haloSpeed * dt;
    const mat = /** @type {import('three').MeshBasicMaterial} */ (obj.material);
    mat.opacity = 0.3 + 0.12 * Math.sin(time * 2.2 + obj.position.y * 4);
  });
}

export function buildChessQueenGroup(T) {
  const mirror = createMirrorQueenMaterial(T);
  const root = new T.Group();

  const { points, finialY, finialR } = buildStauntonProfile(T);
  const body = new T.Mesh(new T.LatheGeometry(points, 256), mirror);
  root.add(body);

  const finial = new T.Mesh(new T.SphereGeometry(finialR, 32, 32), mirror);
  finial.position.y = finialY;
  root.add(finial);

  addTarotHalos(T, root);

  const coreLight = new T.PointLight(0xe8d8ff, 1.65, 11);
  coreLight.position.set(0, 0.02, 0.4);
  root.add(coreLight);

  const crownLight = new T.PointLight(0xfff0ff, 1.1, 6);
  crownLight.position.set(0, finialY * 0.52, 0.2);
  root.add(crownLight);

  root.scale.set(1.02, 1.26, 1.02);

  root.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(root);
  const center = new T.Vector3();
  const size = new T.Vector3();
  box.getCenter(center);
  box.getSize(size);
  root.position.sub(center);
  root.position.y -= size.y * VISUAL_CENTER_BIAS;

  applyQueenRenderOrder(root);

  return { group: root, mirrorMaterial: mirror, coreLight, crownLight };
}
