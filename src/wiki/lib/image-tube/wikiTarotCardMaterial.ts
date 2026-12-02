// @ts-nocheck
import { getTarotAccent } from './tarotCardSvgs'
import { createHoloLineMaterial, updateHoloLineMaterial } from './wikiTarotHoloLines'

/** @type {import('three').Vector3 | null} */
let wp = null;
/** @type {import('three').Vector3 | null} */
let wn = null;
/** @type {import('three').Vector3 | null} */
let wv = null;
/** @type {import('three').Vector3 | null} */
let wl = null;
/** @type {import('three').Quaternion | null} */
let wq = null;

/**
 * @param {typeof import('three')} T
 */
function ensureBuffers(T) {
  if (wp) return;
  wp = new T.Vector3();
  wn = new T.Vector3();
  wv = new T.Vector3();
  wl = new T.Vector3();
  wq = new T.Quaternion();
}

/**
 * @param {number} index
 */
export function tarotAccentHex(index) {
  return parseInt(getTarotAccent(index).replace("#", ""), 16);
}

/**
 * @param {typeof import('three')} T
 * @param {import('three').Texture} texture
 * @param {number} texIndex
 */
/**
 * @param {typeof import('three')} T
 * @param {import('three').Texture} texture
 * @param {number} texIndex
 * @param {{ concealed?: boolean }} [options]
 */
export function createTarotCardMaterial(T, texture, texIndex, options = {}) {
  if (options.concealed) {
    return new T.MeshStandardMaterial({
      map: texture,
      color: new T.Color(0xffffff),
      emissive: new T.Color(0x000000),
      emissiveIntensity: 0,
      metalness: 0,
      roughness: 0.92,
      side: T.DoubleSide,
      transparent: false,
      depthTest: true,
      depthWrite: true
    });
  }
  const accent = getTarotAccent(texIndex);
  const mat = new T.MeshStandardMaterial({
    map: texture,
    color: new T.Color(accent).multiplyScalar(0.42).lerp(new T.Color(0xffffff), 0.58),
    emissive: new T.Color(accent),
    emissiveIntensity: 0.22,
    metalness: 0.06,
    roughness: 0.38,
    side: T.DoubleSide,
    transparent: true,
    opacity: 1,
    depthTest: true,
    depthWrite: true
  });
  return mat;
}

/**
 * @param {typeof import('three')} T
 * @param {import('three').Texture} colorTex
 * @param {import('three').Texture} lineTex
 * @param {number} texIndex
 * @param {number} w
 * @param {number} h
 */
export function createTarotCardStack(T, colorTex, lineTex, texIndex, w, h, options = {}) {
  const concealed = !!options.concealed;
  const group = new T.Group();
  group.userData.tarotCard = true;
  group.userData.texIndex = texIndex;
  group.userData.accentHex = tarotAccentHex(texIndex);
  group.userData.concealed = concealed;

  const geo = new T.PlaneGeometry(w, h);

  const base = new T.Mesh(geo, createTarotCardMaterial(T, colorTex, texIndex, { concealed }));
  base.userData.tarotCardBase = true;
  base.renderOrder = 0;

  const holo = new T.Mesh(geo, createHoloLineMaterial(T, lineTex, texIndex, { concealed }));
  holo.userData.tarotHolo = true;
  holo.position.z = 0.004;
  holo.renderOrder = 1;

  group.add(base, holo);
  return group;
}

/**
 * @param {typeof import('three')} T
 * @param {import('three').Object3D | null} root
 * @param {import('three').PerspectiveCamera} camera
 * @param {number} tubeAngle
 * @param {number} time
 */
export function updateTarotCardLighting(T, root, camera, tubeAngle, time) {
  if (!root?.visible) return;
  ensureBuffers(T);

  wl.set(Math.cos(tubeAngle) * 4 + 2, 5.5, Math.sin(tubeAngle) * 4 + 3).normalize();

  root.traverse((obj) => {
    if (obj.userData.tarotHolo && obj.isMesh) {
      obj.getWorldPosition(wp);
      obj.getWorldQuaternion(wq);
      wn.set(0, 0, 1).applyQuaternion(wq);
      wv.copy(camera.position).sub(wp).normalize();
      const faceCam = Math.max(0, wn.dot(wv));
      updateHoloLineMaterial(
        /** @type {import('three').ShaderMaterial} */ (obj.material),
        tubeAngle,
        time,
        faceCam
      );
      return;
    }

    if (!obj.isMesh || !obj.userData.tarotCardBase) return;
    const mat = /** @type {import('three').MeshStandardMaterial} */ (obj.material);

    if (obj.parent?.userData?.concealed) {
      mat.emissiveIntensity = 0;
      mat.color.setRGB(1, 1, 1);
      mat.opacity = 1;
      return;
    }

    obj.getWorldPosition(wp);
    obj.getWorldQuaternion(wq);
    wn.set(0, 0, 1).applyQuaternion(wq);
    wv.copy(camera.position).sub(wp).normalize();

    const faceCam = Math.max(0, wn.dot(wv));
    const faceLight = Math.max(0, wn.dot(wl));
    const glint = 0.28 + faceCam * 0.35 + faceLight * 0.3;
    const pulse = 0.9 + 0.1 * Math.sin(time * 2.4 + obj.parent.userData.texIndex * 0.65 + tubeAngle);
    const hintReveal = typeof obj.parent.userData.hintReveal === "number" ? obj.parent.userData.hintReveal : 0;
    const hintBoost = hintReveal * (0.22 + faceCam * 0.12);

    mat.emissiveIntensity = 0.16 + glint * 0.18 * pulse + hintBoost;
    mat.opacity = 0.92 + faceCam * 0.06 + hintReveal * 0.04;
    mat.color.setScalar(0.94 + faceLight * 0.08 + hintReveal * 0.1);
  });
}
