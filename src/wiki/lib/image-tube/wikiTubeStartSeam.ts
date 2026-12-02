// @ts-nocheck
/** 环管接缝：每行落在 20|19 或 7|17 之间的管面上，随行旋转 */

/** @type {import('three').Vector3 | null} */
let wpBufA = null;
/** @type {import('three').Vector3 | null} */
let wpBufB = null;
/** @type {import('three').Vector3 | null} */
let wpMid = null;
/** @type {import('three').Vector3 | null} */
let ringDirBuf = null;

/**
 * @param {typeof import('three')} T
 */
function ensureBuffers(T) {
  if (wpBufA) return;
  wpBufA = new T.Vector3();
  wpBufB = new T.Vector3();
  wpMid = new T.Vector3();
  ringDirBuf = new T.Vector3();
}

/**
 * @param {import('three').Object3D} rowGroup
 * @param {number} texIndex
 */
function findCardInRow(rowGroup, texIndex) {
  for (let i = 0; i < rowGroup.children.length; i++) {
    const child = rowGroup.children[i];
    if (child.userData?.tarotCard && child.userData.texIndex === texIndex) {
      return child;
    }
  }
  return null;
}

/**
 * 纤细 chevron（局部 +X）
 * @param {typeof import('three')} T
 */
/** 天文台接缝 chevron（局部 +X），默认约为旧版 2× */
function createElegantArrowGeometry(T) {
  const s = new T.Shape();
  s.moveTo(0.04, 0);
  s.lineTo(0.36, 0.22);
  s.lineTo(0.2, 0);
  s.lineTo(0.36, -0.22);
  s.closePath();
  return new T.ShapeGeometry(s);
}

/**
 * @param {import('three').Vector3[]} points
 * @param {number} passes
 */
function smoothPolyline(points, passes = 1) {
  if (points.length < 3) return points;
  let pts = points;
  for (let p = 0; p < passes; p++) {
    const next = [pts[0].clone()];
    for (let i = 1; i < pts.length - 1; i++) {
      const v = pts[i].clone();
      v.x = (pts[i - 1].x + pts[i].x * 2 + pts[i + 1].x) * 0.25;
      v.y = (pts[i - 1].y + pts[i].y * 2 + pts[i + 1].y) * 0.25;
      v.z = (pts[i - 1].z + pts[i].z * 2 + pts[i + 1].z) * 0.25;
      next.push(v);
    }
    next.push(pts[pts.length - 1].clone());
    pts = next;
  }
  return pts;
}

/**
 * @param {typeof import('three')} T
 * @param {{ accentHex?: number; maxRowArrows?: number }} [opts]
 */
export function buildTubeStartSeam(T, opts = {}) {
  const accentHex = opts.accentHex ?? 0xc9b8ff;
  const maxRowArrows = opts.maxRowArrows ?? 18;
  const group = new T.Group();
  group.name = "tubeStartSeam";

  const glowMat = new T.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.18,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide
  });
  const lineMat = new T.LineBasicMaterial({
    color: 0xe8e4ff,
    transparent: true,
    opacity: 0.5,
    blending: T.AdditiveBlending,
    depthWrite: false
  });

  const glow = new T.Mesh(new T.BufferGeometry(), glowMat);
  const line = new T.Line(new T.BufferGeometry(), lineMat);
  glow.renderOrder = -2;
  line.renderOrder = -1;
  group.add(glow, line);

  const chevronGeo = createElegantArrowGeometry(T);
  /** @type {import('three').Mesh[]} */
  const arrows = [];
  const arrowMat = new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 1,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide
  });

  for (let a = 0; a < maxRowArrows; a++) {
    const mesh = new T.Mesh(chevronGeo, arrowMat.clone());
    mesh.renderOrder = 0;
    mesh.visible = false;
    mesh.userData.baseOpacity = 1;
    arrows.push(mesh);
    group.add(mesh);
  }

  group.userData.seamGlow = glow;
  group.userData.seamLine = line;
  group.userData.seamArrows = arrows;
  group.userData.seamCurve = null;
  group.userData.tubeRadius = opts.tubeRadius ?? 4;
  group.userData.seamRadiusOutset = opts.seamRadiusOutset ?? 0.05;

  return { group };
}

/**
 * @param {import('three').Object3D} ud
 * @param {import('three').Curve} curve
 * @param {typeof import('three')} T
 */
function applyCurveToMeshes(ud, curve, T) {
  if (ud.seamGlow?.geometry) ud.seamGlow.geometry.dispose();
  if (ud.seamLine?.geometry) ud.seamLine.geometry.dispose();

  ud.seamGlow.geometry = new T.TubeGeometry(curve, 120, 0.007, 4, false);
  ud.seamLine.geometry = new T.BufferGeometry().setFromPoints(curve.getPoints(160));
  ud.seamCurve = curve;
}

/**
 * @param {import('three').Group} group
 * @param {import('three').Group[]} tubeRowGroups
 * @param {typeof import('three')} T
 * @param {import('three').Object3D} spaceRoot
 * @param {{
 *   tubeRadius?: number;
 *   seamRadiusOutset?: number;
 *   getSeamPair?: (baseRow: number) => [number, number];
 * }} [opts]
 */
export function updateTubeStartSeamAnchors(group, tubeRowGroups, T, spaceRoot, opts = {}) {
  if (!group?.userData?.seamLine || !tubeRowGroups?.length || !spaceRoot) return;

  ensureBuffers(T);
  const ud = group.userData;
  const tubeRadius = opts.tubeRadius ?? ud.tubeRadius ?? 4;
  const seamOutset = opts.seamRadiusOutset ?? ud.seamRadiusOutset ?? 0.05;
  const getPair =
    opts.getSeamPair ??
    ((/** @type {number} */ baseRow) => (baseRow % 2 === 0 ? [20, 19] : [7, 17]));

  spaceRoot.updateMatrixWorld(true);

  /** @type {{ point: import('three').Vector3; dir: import('three').Vector3 }[]} */
  const rowSeams = [];

  for (let i = 0; i < tubeRowGroups.length; i++) {
    const rowGroup = tubeRowGroups[i];
    const baseRow = i % (opts.tubeRows ?? 5);
    const [arcA, arcB] = getPair(baseRow);
    const cardA = findCardInRow(rowGroup, arcA);
    const cardB = findCardInRow(rowGroup, arcB);
    if (!cardA || !cardB) continue;

    cardA.getWorldPosition(wpBufA);
    cardB.getWorldPosition(wpBufB);
    wpMid.copy(wpBufA).add(wpBufB).multiplyScalar(0.5);

    const radialLen = Math.hypot(wpMid.x, wpMid.z);
    if (radialLen < 1e-6) continue;
    const r = tubeRadius + seamOutset;
    wpMid.x = (wpMid.x / radialLen) * r;
    wpMid.z = (wpMid.z / radialLen) * r;

    ringDirBuf.set(wpBufB.x - wpBufA.x, 0, wpBufB.z - wpBufA.z);
    if (ringDirBuf.lengthSq() < 1e-8) continue;
    ringDirBuf.normalize();

    const local = wpMid.clone();
    spaceRoot.worldToLocal(local);
    rowSeams.push({ point: local, dir: ringDirBuf.clone() });
  }

  if (rowSeams.length < 2) {
    for (const mesh of ud.seamArrows ?? []) mesh.visible = false;
    return;
  }

  rowSeams.sort((a, b) => b.point.y - a.point.y);
  const anchors = rowSeams.map((r) => r.point);
  const smoothed = smoothPolyline(anchors, 2);
  const curve = new T.CatmullRomCurve3(smoothed, false, "centripetal", 0.22);
  applyCurveToMeshes(ud, curve, T);

  const arrows = ud.seamArrows ?? [];
  for (let a = 0; a < arrows.length; a++) {
    const mesh = arrows[a];
    if (a >= rowSeams.length) {
      mesh.visible = false;
      continue;
    }

    mesh.visible = true;
    const pt = rowSeams[a].point;
    const dir = rowSeams[a].dir;
    mesh.position.copy(pt);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), dir);
    mesh.scale.set(1.64, 1.64, 1.64);
    mesh.userData.baseOpacity = 1;
  }
}

/**
 * @param {import('three').Group} group
 * @param {number} accentHex
 * @param {number} time
 * @param {{ laserMix?: number; sealedAccentHex?: number }} [opts]
 */
export function updateTubeStartSeam(group, accentHex, time, opts = {}) {
  if (!group) return;
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.6);
  const ud = group.userData;
  const sealed = opts.sealedAccentHex ?? 0x5c4a78;
  const mix = Math.max(0, Math.min(1, opts.laserMix ?? 1));
  const sr = (sealed >> 16) & 255;
  const sg = (sealed >> 8) & 255;
  const sb = sealed & 255;
  const ar = (accentHex >> 16) & 255;
  const ag = (accentHex >> 8) & 255;
  const ab = accentHex & 255;
  const blendHex =
    ((Math.round(sr + (ar - sr) * mix) & 255) << 16) |
    ((Math.round(sg + (ag - sg) * mix) & 255) << 8) |
    (Math.round(sb + (ab - sb) * mix) & 255);

  if (ud.seamGlow?.material) {
    const m = /** @type {import('three').MeshBasicMaterial} */ (ud.seamGlow.material);
    m.color.setHex(blendHex);
    m.opacity = 0.14 + pulse * 0.08;
  }
  if (ud.seamLine?.material) {
    const m = /** @type {import('three').LineBasicMaterial} */ (ud.seamLine.material);
    m.color.setHex(blendHex);
    m.opacity = 0.42 + pulse * 0.1;
  }

  for (const mesh of ud.seamArrows ?? []) {
    if (!mesh.visible) continue;
    const mat = /** @type {import('three').MeshBasicMaterial} */ (mesh.material);
    if (!mat) continue;
    mat.color.setHex(0xffffff);
    const base = mesh.userData.baseOpacity ?? 1;
    mat.opacity = Math.min(1, base * (0.97 + pulse * 0.03));
  }
}
