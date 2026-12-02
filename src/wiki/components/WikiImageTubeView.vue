<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, shallowRef, watch } from "vue";
import {
  buildTarotCardSvg,
  buildTarotCardLinesSvg,
  TAROT_CARD_COUNT,
  TUBE_ROW_ARCANA_COUNT,
  getTubeArcanaIndex,
  getTubeRowSeamArcanaPair,
  tubeColLeftToRight
} from "@/wiki/lib/image-tube/tarotCardSvgs";
import { buildTubeStartSeam, updateTubeStartSeam, updateTubeStartSeamAnchors } from "@/wiki/lib/image-tube/wikiTubeStartSeam";
import {
  createTarotCardStack,
  createTarotCardMaterial,
  updateTarotCardLighting
} from "@/wiki/lib/image-tube/wikiTarotCardMaterial";
import {
  readPolissh6MetaTubeRevealPlayed,
  markPolissh6MetaTubeRevealPlayed,
  readPolissh6MetaTubeRevealPending,
  clearPolissh6MetaTubeRevealPending,
  readPolissh6MetaTubeFirstCardTitlePlayed,
  markPolissh6MetaTubeFirstCardTitlePlayed
} from "@/wiki/lib/image-tube/wikiMetaTubeRevealStorage";
import {
  getMetaTubeRevealFrame,
  easeOutCubic,
  clamp01,
  META_TUBE_HINT_STAGGER_MS,
  META_TUBE_SEALED_SEAM_ACCENT,
  META_TUBE_REVEAL_START_DELAY_MS
} from "@/wiki/lib/image-tube/wikiMetaTubeRevealCinematic";
import {
  buildChessQueenGroup,
  applyQueenRenderOrder,
  updateQueenTarotPresence,
  animateQueenHalos
} from "@/wiki/lib/image-tube/wikiChessQueenMesh";
import { WIKI_IMAGE_TUBE_COPY } from "@/wiki/lib/image-tube/wikiImageTubeStrings";
import { buildCosmosBackground, getWorldlinePalette } from "@/wiki/lib/image-tube/wikiTubeCosmosBackground";
import WikiTarotCardReveal from "@/wiki/components/WikiTarotCardReveal.vue";

const props = defineProps({
  /** META 元题已解封：显示真牌面；否则为问号牌面 */
  metaTubeRevealed: { type: Boolean, default: false },
  /** 为 true 时允许进入 META 题目页（活动列表已放出 FINAL 题） */
  metaTopicUnlocked: { type: Boolean, default: false },
  /** 为 true 时天文台可点牌（已解出 FINAL 线终点题） */
  finalSolved: { type: Boolean, default: false },
  /** Takara 资源根，与 PolisWikiApp `asset-base-url` 一致（背面剧情插图） */
  assetBaseUrl: { type: String, default: "" }, paused: {type: Boolean, default: false}
});

const emit = defineEmits(["home", "open-meta", "meta-reveal-finished"]);

const sectionRoot = ref(null);
const canvasHost = ref(null);
const canvasWrap = ref(null);
const scrollProgress = ref(0);
const revealOpen = ref(false);
const revealCardIndex = ref(0);
const revealOriginX = ref(0);
const revealOriginY = ref(0);
/** 首次点开大卡：牌名 0.3s 淡入 */
const revealTitleFade = ref(false);
/** META 首次解封揭晓（仅动画期间；解锁后常态画面不变） */
const metaCinematicActive = ref(false);
const metaCinematicProgress = ref(0);
const metaCinematicPhase = ref("flash");
const metaCinematicFlash = ref(0);
const metaCinematicRing = ref(0);
const metaCinematicVignette = ref(0.92);

const metaCinematicPhaseLabel = computed(() => {
  const p = metaCinematicPhase.value;
  if (p === "dissolve") return WIKI_IMAGE_TUBE_COPY.metaRevealPhaseDissolve;
  if (p === "names") return WIKI_IMAGE_TUBE_COPY.metaRevealPhaseNames;
  if (p === "finale") return WIKI_IMAGE_TUBE_COPY.metaRevealPhaseFinale;
  return WIKI_IMAGE_TUBE_COPY.metaRevealPhaseFlash;
});

/** FINAL 终点未答对时：遮罩阻挡点牌，仍可透过半透明层看到 3D 场景 */
const tubeFinalLocked = computed(() => !props.finalSolved);

const rendererRef = shallowRef(null);
let scene = null;
let camera = null;
let tubeContentGroup = null;
/** @type {import('three').Group | null} */
let centerQueen = null;
let centerQueenOffsetY = 0;
/** @type {import('three').PointLight | null} */
let queenCoreLight = null;
/** @type {import('three').PointLight | null} */
let queenCrownLight = null;
/** @type {import('three').SpotLight | null} */
let queenSpot = null;
/** @type {import('three').PointLight | null} */
let cardOrbitLight = null;
let queenCosmosTime = 0;
/** @type {import('three').CubeCamera | null} */
let queenEnvCamera = null;
/** @type {import('three').WebGLCubeRenderTarget | null} */
let queenEnvTarget = null;
/** @type {import('three').MeshPhysicalMaterial | null} */
let queenMirrorMaterial = null;
/** @type {import('three').Vector3 | null} */
let queenEnvProbe = null;
/** @type {import('three').PMREMGenerator | null} */
let pmremGenerator = null;
/** @type {import('three').WebGLRenderTarget | null} */
let queenPmremRT = null;
/** @type {import('three').GridHelper | null} */
let sceneGrid = null;
/** @type {ReturnType<typeof buildCosmosBackground> | null} */
let cosmosBg = null;
let envMapFrame = 0;
let animationId = 0;
let resizeObserver = null;
/** @type {ResizeObserver | null} */
let topbarResizeObserver = null;
let wheelTarget = null;
/** @type {HTMLElement | null} */
let dragTarget = null;
/** @type {HTMLCanvasElement | null} */
let dragCanvasEl = null;

/** ??????? ? ???? */
const DRAG_ROTATE_PER_PX = 0.0021;
const DRAG_SPIN_PER_PX = 0.0006;
const DRAG_AXIS_THRESHOLD_PX = 8;
const SCROLL_DRAG_PER_PX = 0.0045;

let dragPointerId = -1;
let dragActive = false;
let dragPending = false;
/** @type {'none' | 'rotate' | 'scroll'} */
let dragMode = "none";
let dragStartX = 0;
let dragStartY = 0;
let dragLastX = 0;
let dragLastY = 0;
let suppressClickUntil = 0;
/** @type {{ id: number; x: number; y: number; moved: boolean } | null} */
let touchTap = null;
let tapHandledOnTouch = false;
/** @type {typeof import('three') | null} */
let THREE = null;
/** @type {import('three').Raycaster | null} */
let tarotRaycaster = null;
/** @type {import('three').Vector2 | null} */
let tarotPointerNdc = null;
/** @type {import('three').Texture[]} */
const loadedTextures = [];
/** @type {import('three').Texture[]} */
const loadedLineTextures = [];

/** Codrops FiberScene ImageTube layout */
const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TUBE_ROWS = mobile ? 2 : 5;
const TUBE_COLS = TUBE_ROW_ARCANA_COUNT;
const TUBE_REPEAT = 3;
const TUBE_RADIUS = 4;
const TUBE_Y_SPACING = 2.18;
const TILE_W = 1.06;
const TILE_H = 1.38;
const TAROT_TEX_W = mobile ? 256 : 512;
const TAROT_TEX_H = mobile ? 384 : 768;
const LOOP_HEIGHT = TUBE_ROWS * TUBE_Y_SPACING;

let scrollTargetY = 0;
let scrollCurrentY = 0;
let smoothGridScrollY = 0;
let tubeAngle = 0;
let spinVelocity = 0;
let naturalDir = 1;
/** @type {import('three').Group[]} */
let tubeRowGroups = [];
/** @type {number[]} */
let tubeRowSpeeds = [];
/** @type {import('three').Group | null} */
let tubeStartSeam = null;
/** ????????? initScene????? bump ? dispose */
let sceneMountToken = 0;
let sceneTeardownDone = false;
/** @type {boolean | null} */
let tubeTexturesRevealed = null;
/** @type {import('three').Color | null} */
let concealTintColor = null;
let queenRevealEyeBoost = 0;
let cinematicOrbitBoost = 0;
/**
 * @type {{
 *   active: boolean;
 *   startMs: number;
 *   cards: {
 *     group: import('three').Group;
 *     base: import('three').Mesh;
 *     holo: import('three').Mesh | null;
 *     reveal: import('three').Mesh | null;
 *     texIndex: number;
 *     revealedLineTex: import('three').Texture | null;
 *   }[];
 *   revealedPacks: { colorTex: import('three').Texture; lineTex: import('three').Texture; index: number }[];
 *   hintOrder: { texIndex: number; groups: import('three').Group[]; sortY: number }[];
 * } | null}
 */
let metaRevealCinematic = null;
let metaRevealStartDelayTimer = 0;

function isMetaRevealCinematicBusy() {
  return !!(metaRevealCinematic?.active || metaRevealCinematic?.awaitingDelay);
}

function cancelMetaRevealStartDelay() {
  if (!metaRevealStartDelayTimer) return;
  clearTimeout(metaRevealStartDelayTimer);
  metaRevealStartDelayTimer = 0;
}

function beginMetaTubeRevealCinematicPlayback() {
  if (!metaRevealCinematic?.awaitingDelay) return;
  metaRevealCinematic.awaitingDelay = false;
  metaRevealCinematic.active = true;
  metaRevealCinematic.startMs = performance.now();
  metaCinematicActive.value = true;
  metaCinematicProgress.value = 0;
  metaCinematicPhase.value = "flash";
  canvasWrap.value?.classList.add("is-meta-reveal-cinematic");
}

/**
 * @param {number} index
 * @param {typeof import('three')} T
 */
/**
 * @param {string} svg
 * @param {typeof import('three')} T
 * @param {import('three').Texture[]} store
 */
function rasterizeSvgToTexture(svg, T, store) {
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = TAROT_TEX_W;
      canvas.height = TAROT_TEX_H;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("canvas 2d unavailable"));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, TAROT_TEX_W, TAROT_TEX_H);
      const tex = new T.CanvasTexture(canvas);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 8;
      store.push(tex);
      resolve(tex);
    };
    img.onerror = () => reject(new Error("tarot svg load failed"));
    img.src = url;
  });
}

/**
 * @param {number} index
 * @param {typeof import('three')} T
 */
function loadTarotTextures(index, T, concealed = false) {
  const i = index % TAROT_CARD_COUNT;
  const opts = { concealed };
  return Promise.all([
    rasterizeSvgToTexture(buildTarotCardSvg(i, opts), T, loadedTextures),
    rasterizeSvgToTexture(buildTarotCardLinesSvg(i, opts), T, loadedLineTextures)
  ]).then(([colorTex, lineTex]) => ({ colorTex, lineTex, index: i }));
}

/**
 * @param {boolean} revealed
 */
function shouldRunMetaTubeRevealCinematic() {
  if (readPolissh6MetaTubeRevealPlayed()) return false;
  if (readPolissh6MetaTubeRevealPending()) return true;
  return props.metaTubeRevealed;
}

async function applyTubeCardTextures(revealed) {
  if (!THREE || !tubeContentGroup || sceneTeardownDone) return;
  if (isMetaRevealCinematicBusy()) return;
  if (!readPolissh6MetaTubeRevealPlayed() && revealed && shouldRunMetaTubeRevealCinematic()) {
    if (!isMetaRevealCinematicBusy()) void startMetaTubeRevealCinematic(sceneMountToken);
    return;
  }
  if (tubeTexturesRevealed === revealed) return;
  tubeTexturesRevealed = revealed;
  const concealed = !revealed;

  loadedTextures.forEach((t) => safeThreeDispose(t));
  loadedTextures.length = 0;
  loadedLineTextures.forEach((t) => safeThreeDispose(t));
  loadedLineTextures.length = 0;

  const textures = await Promise.all(
    Array.from({ length: TAROT_CARD_COUNT }, (_, i) => loadTarotTextures(i, THREE, concealed))
  );
  if (!tubeContentGroup || sceneTeardownDone) return;

  tubeContentGroup.traverse((obj) => {
    if (obj.userData?.tarotCard) {
      obj.userData.concealed = concealed;
    }
    if (!obj.isMesh) return;
    const card = obj.parent;
    if (!card?.userData?.tarotCard) return;
    const ti = card.userData.texIndex;
    const pack = textures[ti];
    if (!pack) return;
    if (obj.userData.tarotCardBase) {
      const mat = /** @type {import('three').MeshStandardMaterial} */ (obj.material);
      mat.map = pack.colorTex;
      mat.needsUpdate = true;
    }
    if (obj.userData.tarotHolo && obj.material?.uniforms?.uLineMap) {
      obj.material.uniforms.uLineMap.value = pack.lineTex;
      if (obj.material.uniforms.uStrength) {
        obj.material.uniforms.uStrength.value = concealed ? 0.38 : 0.92;
      }
      obj.material.userData.concealed = concealed;
    }
  });
}

watch(
  () => props.metaTubeRevealed,
  (revealed) => {
    if (!revealed && !readPolissh6MetaTubeRevealPending()) {
      void applyTubeCardTextures(false);
      return;
    }
    if (readPolissh6MetaTubeRevealPlayed()) {
      if (revealed) void applyTubeCardTextures(true);
      return;
    }
    if (tubeContentGroup && THREE && !isMetaRevealCinematicBusy()) {
      void startMetaTubeRevealCinematic(sceneMountToken);
    }
  }
);

function collectTubeTarotCards() {
  /** @type {NonNullable<typeof metaRevealCinematic>['cards']} */
  const cards = [];
  if (!tubeContentGroup) return cards;
  tubeContentGroup.traverse((obj) => {
    if (!obj.userData?.tarotCard || obj.userData.tarotRevealLayer) return;
    if (cards.some((c) => c.group === obj)) return;
    const group = /** @type {import('three').Group} */ (obj);
    /** @type {import('three').Mesh | null} */
    let base = null;
    /** @type {import('three').Mesh | null} */
    let holo = null;
    group.traverse((child) => {
      if (child.userData.tarotCardBase) base = /** @type {import('three').Mesh} */ (child);
      if (child.userData.tarotHolo) holo = /** @type {import('three').Mesh} */ (child);
    });
    if (!base) return;
    cards.push({
      group,
      base,
      holo,
      reveal: null,
      texIndex: group.userData.texIndex,
      revealedLineTex: null
    });
  });
  return cards;
}

/**
 * @param {NonNullable<typeof metaRevealCinematic>['cards']} cards
 * @param {typeof import('three')} T
 */
function buildHintWaveOrder(cards, T) {
  const tmp = new T.Vector3();
  /** @type {Map<number, { texIndex: number; groups: import('three').Group[]; sortY: number }>} */
  const byIndex = new Map();
  for (const c of cards) {
    const ti = c.texIndex;
    if (!byIndex.has(ti)) byIndex.set(ti, { texIndex: ti, groups: [], sortY: -Infinity });
    const entry = byIndex.get(ti);
    entry.groups.push(c.group);
    c.group.getWorldPosition(tmp);
    entry.sortY = Math.max(entry.sortY, tmp.y);
  }
  return Array.from(byIndex.values()).sort((a, b) => a.sortY - b.sortY);
}

async function startMetaTubeRevealCinematic(mountToken) {
  if (!THREE || !tubeContentGroup || sceneTeardownDone) return;
  if (!shouldRunMetaTubeRevealCinematic()) return;
  if (isMetaRevealCinematicBusy()) return;

  cancelMetaRevealStartDelay();
  clearPolissh6MetaTubeRevealPending();

  const cards = collectTubeTarotCards();
  if (!cards.length) return;

  const [concealedPacks, revealedPacks] = await Promise.all([
    Promise.all(Array.from({ length: TAROT_CARD_COUNT }, (_, i) => loadTarotTextures(i, THREE, true))),
    Promise.all(Array.from({ length: TAROT_CARD_COUNT }, (_, i) => loadTarotTextures(i, THREE, false)))
  ]);
  if (!sceneMountActive(mountToken) || sceneTeardownDone || readPolissh6MetaTubeRevealPlayed()) {
    return;
  }

  if (!concealTintColor) concealTintColor = new THREE.Color(0x7a7588);

  for (const c of cards) {
    const pack = revealedPacks[c.texIndex];
    const conc = concealedPacks[c.texIndex];
    if (!pack) continue;
    if (c.reveal) {
      c.group.remove(c.reveal);
      safeThreeDispose(/** @type {import('three').Material} */ (c.reveal.material));
      c.reveal = null;
    }
    const baseMat = /** @type {import('three').MeshStandardMaterial | undefined} */ (c.base?.material);
    if (baseMat && conc) {
      baseMat.map = conc.colorTex;
      baseMat.opacity = 1;
      baseMat.needsUpdate = true;
    }
    if (c.holo?.material?.uniforms?.uLineMap && conc) {
      c.holo.material.uniforms.uLineMap.value = conc.lineTex;
    }
    const revealMat = createTarotCardMaterial(THREE, pack.colorTex, c.texIndex);
    revealMat.transparent = true;
    revealMat.opacity = 0;
    revealMat.depthWrite = false;
    const revealMesh = new THREE.Mesh(c.base.geometry, revealMat);
    revealMesh.userData.tarotRevealLayer = true;
    revealMesh.position.copy(c.base.position);
    revealMesh.position.z = 0.002;
    revealMesh.renderOrder = 0.5;
    c.group.add(revealMesh);
    c.reveal = revealMesh;
    c.revealedLineTex = pack.lineTex;
  }

  metaRevealCinematic = {
    active: false,
    awaitingDelay: true,
    startMs: 0,
    cards,
    revealedPacks,
    hintOrder: buildHintWaveOrder(cards, THREE)
  };

  metaRevealStartDelayTimer = window.setTimeout(() => {
    metaRevealStartDelayTimer = 0;
    if (!sceneMountActive(mountToken) || sceneTeardownDone || readPolissh6MetaTubeRevealPlayed()) {
      metaRevealCinematic = null;
      return;
    }
    beginMetaTubeRevealCinematicPlayback();
  }, META_TUBE_REVEAL_START_DELAY_MS);
}

function finishMetaTubeRevealCinematic() {
  if (!metaRevealCinematic) return;
  cancelMetaRevealStartDelay();
  markPolissh6MetaTubeRevealPlayed();

  for (const c of metaRevealCinematic.cards) {
    const pack = metaRevealCinematic.revealedPacks[c.texIndex];
    const baseMat = /** @type {import('three').MeshStandardMaterial | undefined} */ (c.base?.material);
    if (pack && baseMat) {
      baseMat.map = pack.colorTex;
      baseMat.opacity = 1;
      baseMat.transparent = true;
      baseMat.needsUpdate = true;
    }
    if (c.holo?.material?.uniforms?.uLineMap && pack) {
      c.holo.material.uniforms.uLineMap.value = pack.lineTex;
    }
    c.group.userData.hintReveal = 1;
    c.group.scale.setScalar(1);
    if (c.reveal) {
      c.group.remove(c.reveal);
      safeThreeDispose(/** @type {import('three').Material} */ (c.reveal.material));
      c.reveal = null;
    }
  }

  tubeTexturesRevealed = true;
  metaRevealCinematic = null;
  queenRevealEyeBoost = 0;
  cinematicOrbitBoost = 0;
  metaCinematicActive.value = false;
  metaCinematicProgress.value = 0;
  metaCinematicFlash.value = 0;
  canvasWrap.value?.classList.remove("is-meta-reveal-cinematic");
  emit("meta-reveal-finished");
}

/**
 * @param {number} elapsedMs
 * @param {{ accent: number }} pal
 */
function applyMetaRevealCinematicFrame(elapsedMs, pal) {
  if (!metaRevealCinematic?.active || !THREE) return null;
  const frame = getMetaTubeRevealFrame(elapsedMs);
  const peel = frame.peel ?? frame.dissolve;

  metaCinematicProgress.value = frame.progress;
  metaCinematicPhase.value = frame.phase;
  metaCinematicFlash.value = frame.flash;
  metaCinematicRing.value = frame.ringOpen;
  metaCinematicVignette.value = frame.vignette;
  cinematicOrbitBoost = frame.flash * 2.4 + frame.finale * 1.1;

  for (const c of metaRevealCinematic.cards) {
    const baseMat = /** @type {import('three').MeshStandardMaterial | undefined} */ (c.base?.material);
    const revMat = /** @type {import('three').MeshStandardMaterial | undefined} */ (c.reveal?.material);
    const accent = new THREE.Color(c.group.userData.accentHex ?? pal.accent);
    if (baseMat) {
      baseMat.opacity = Math.max(0, 1 - peel * 1.05);
      baseMat.color.copy(concealTintColor).lerp(accent, peel * 0.42 + frame.flash * 0.18);
      baseMat.emissive.copy(accent);
      baseMat.emissiveIntensity = frame.flash * 0.55 * (1 - peel * 0.7);
    }
    if (revMat) {
      revMat.opacity = Math.max(0, (peel - 0.06) / 0.94);
      revMat.emissive.copy(accent);
      revMat.emissiveIntensity = peel * 0.35 + frame.finale * 0.22;
    }
    if (c.holo?.material?.uniforms?.uLineMap && c.revealedLineTex && peel > 0.42) {
      c.holo.material.uniforms.uLineMap.value = c.revealedLineTex;
    }
  }

  const elapsedHint = elapsedMs - 880;
  for (let i = 0; i < metaRevealCinematic.hintOrder.length; i++) {
    const hr = easeOutCubic(clamp01((elapsedHint - i * META_TUBE_HINT_STAGGER_MS) / 520));
    const punch = hr * (1 - hr) * 4;
    for (const g of metaRevealCinematic.hintOrder[i].groups) {
      g.userData.hintReveal = hr;
      g.scale.setScalar(1 + punch * 0.09);
    }
  }

  queenRevealEyeBoost = frame.queenEye;

  if (frame.done) finishMetaTubeRevealCinematic();
  return frame;
}

/**
 * @param {import('three').Texture[]} textures
 * @param {typeof import('three')} T
 */
function buildTubeCards(textures, T, concealed = false) {
  const group = new T.Group();
  tubeRowGroups = [];
  tubeRowSpeeds = [];

  for (let r = 0; r < TUBE_ROWS; r++) {
    const t = TUBE_ROWS <= 1 ? 0 : r / (TUBE_ROWS - 1);
    tubeRowSpeeds.push(0.65 + t * 0.9);
  }

  const totalRows = TUBE_ROWS * TUBE_REPEAT;

  for (let rowIndex = 0; rowIndex < totalRows; rowIndex++) {
    const y = (rowIndex - (totalRows - 1) / 2) * TUBE_Y_SPACING;
    const baseRow = rowIndex % TUBE_ROWS;
    const rowOffset = baseRow % 2 === 0 ? 0 : 0.5;

    const rowGroup = new THREE.Group();
    rowGroup.position.y = y;

    for (let col = 0; col < TUBE_COLS; col++) {
      const colLtr = tubeColLeftToRight(col, TUBE_COLS);
      const theta = ((colLtr + rowOffset) / TUBE_COLS) * Math.PI * 2;
      const x = Math.cos(theta) * TUBE_RADIUS;
      const z = Math.sin(theta) * TUBE_RADIUS;
      const ry = -(theta + Math.PI / 2);
      const texIndex = getTubeArcanaIndex(baseRow, col);

      const card = createTarotCardStack(
        T,
        textures[texIndex].colorTex,
        textures[texIndex].lineTex,
        texIndex,
        TILE_W,
        TILE_H
      );
      card.position.set(x, 0, z);
      card.rotation.y = ry + Math.PI;
      rowGroup.add(card);
    }

    group.add(rowGroup);
    tubeRowGroups.push(rowGroup);
  }

  return group;
}

function sceneMountActive(mountToken) {
  return mountToken === sceneMountToken && !sceneTeardownDone;
}

/** @param {{ dispose?: () => void } | null | undefined} resource */
function safeThreeDispose(resource) {
  if (!resource?.dispose) return;
  try {
    resource.dispose();
  } catch {
    /* renderer / context may already be gone */
  }
}

async function initScene(mountToken) {
  if (!canvasHost.value || !sceneMountActive(mountToken)) return;

  sceneTeardownDone = false;
  THREE = await import("three");
  if (!sceneMountActive(mountToken)) return;
  tarotRaycaster = new THREE.Raycaster();
  tarotPointerNdc = new THREE.Vector2();

  const host = canvasHost.value;
  const width = host.clientWidth || 320;
  const height = host.clientHeight || 480;

  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 80);
  camera.position.set(0, 0.12, 8.1);
  camera.lookAt(0, -0.02, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: !mobile,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.sortObjects = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  host.appendChild(renderer.domElement);
  rendererRef.value = renderer;

  sceneGrid = new THREE.GridHelper(24, 24, 0xb8a8e8, 0x6e5c9a);
  sceneGrid.position.y = -2.2;
  sceneGrid.renderOrder = -3;
  const gridMats = Array.isArray(sceneGrid.material) ? sceneGrid.material : [sceneGrid.material];
  gridMats.forEach((m) => {
    m.transparent = true;
    m.opacity = 0.28;
    m.depthWrite = false;
    m.blending = THREE.NormalBlending;
  });
  scene.add(sceneGrid);

  const hemi = new THREE.HemisphereLight(0xc9b8ff, 0x1a0e2e, 0.62);
  const amb = new THREE.AmbientLight(0x6a5a8a, 0.38);
  const key = new THREE.DirectionalLight(0xffffff, 1.65);
  key.position.set(3, 7, 6);
  cardOrbitLight = new THREE.PointLight(0xc9b8ff, 1.75, 18);
  cardOrbitLight.position.set(4, 2, 0);
  scene.add(cardOrbitLight);
  const rim = new THREE.DirectionalLight(0x9b7bff, 1.0);
  rim.position.set(-4, 2, -3);
  const fill = new THREE.PointLight(0xc9b8ff, 0.75, 22);
  fill.position.set(0, 1.5, 5);
  const queenGlow = new THREE.PointLight(0xf0e8ff, 1.05, 12);
  queenGlow.position.set(0, -0.05, 2.5);
  scene.add(hemi, amb, key, rim, fill, queenGlow);

  cosmosBg = buildCosmosBackground(THREE, scene, { hemi, rim, fill });
  scene.add(cosmosBg.group);

  const revealPlayed = readPolissh6MetaTubeRevealPlayed();
  const concealed = !revealPlayed || !props.metaTubeRevealed;
  const textures = await Promise.all(
    Array.from({ length: TAROT_CARD_COUNT }, (_, i) => loadTarotTextures(i, THREE, concealed))
  );
  if (!sceneMountActive(mountToken)) {
    disposeScene();
    return;
  }

  tubeTexturesRevealed = revealPlayed && props.metaTubeRevealed;
  tubeContentGroup = buildTubeCards(textures, THREE, concealed);
  scene.add(tubeContentGroup);

  if (shouldRunMetaTubeRevealCinematic()) {
    void startMetaTubeRevealCinematic(mountToken);
  }

  try {
    tubeStartSeam = buildTubeStartSeam(THREE, {
      maxRowArrows: TUBE_ROWS * TUBE_REPEAT,
      tubeRadius: TUBE_RADIUS,
      seamRadiusOutset: 0.05
    }).group;
    tubeContentGroup.add(tubeStartSeam);
  } catch {
    tubeStartSeam = null;
  }

  const queenBuilt = buildChessQueenGroup(THREE);
  centerQueen = queenBuilt.group;
  queenMirrorMaterial = queenBuilt.mirrorMaterial;
  queenCoreLight = queenBuilt.coreLight;
  queenCrownLight = queenBuilt.crownLight;
  centerQueenOffsetY = centerQueen.position.y;
  applyQueenRenderOrder(centerQueen);
  scene.add(centerQueen);

  queenSpot = new THREE.SpotLight(0xfff8ff, 2.4, 30, Math.PI / 4.2, 0.32, 1.1);
  queenSpot.position.set(2.2, 5.5, 6.5);
  queenSpot.target = centerQueen;
  scene.add(queenSpot);

  queenEnvTarget = new THREE.WebGLCubeRenderTarget(mobile ? 128 : 256);
  queenEnvTarget.texture.mapping = THREE.CubeReflectionMapping;
  queenEnvCamera = new THREE.CubeCamera(0.15, 80, queenEnvTarget);
  queenEnvProbe = new THREE.Vector3();
  pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileCubemapShader();

  resizeObserver = new ResizeObserver(() => {
    if (!canvasHost.value || !renderer || !camera) return;
    const w = canvasHost.value.clientWidth;
    const h = canvasHost.value.clientHeight;
    if (w < 1 || h < 1) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(host);

  if (!sceneMountActive(mountToken)) {
    disposeScene();
    return;
  }

  bindTubeDrag();

  let lastTime = performance.now();
  const tick = (now) => {
    animationId = requestAnimationFrame(tick);
    if (!renderer || !scene || !camera || !THREE || sceneTeardownDone) return;

    if (document.hidden || revealOpen.value || props.paused) {lastTime = now; return;}
    if(now-lastTime < (mobile || reducedMotion ? 1000/30 : 1000/60)-1) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    scrollCurrentY += (scrollTargetY - scrollCurrentY) * 0.12;
    if (scrollCurrentY > LOOP_HEIGHT / 2) {
      scrollCurrentY -= LOOP_HEIGHT;
      scrollTargetY -= LOOP_HEIGHT;
    } else if (scrollCurrentY < -LOOP_HEIGHT / 2) {
      scrollCurrentY += LOOP_HEIGHT;
      scrollTargetY += LOOP_HEIGHT;
    }

    const damping = 0.92;
    spinVelocity *= Math.pow(damping, dt * 60);
    spinVelocity = Math.max(-2, Math.min(2, spinVelocity));

    const baseSpeed = reducedMotion ? 0 : naturalDir * 0.12;
    tubeAngle += (baseSpeed + spinVelocity) * dt;

    queenCosmosTime += dt;
    const scrollPhase = ((scrollCurrentY / LOOP_HEIGHT) % 1 + 1) % 1;
    scrollProgress.value = scrollPhase;
    smoothGridScrollY +=
      (scrollCurrentY - smoothGridScrollY) * (1 - Math.exp(-4.2 * dt));
    if (sceneGrid) {
      sceneGrid.position.y = -2.2 + smoothGridScrollY * 0.11;
    }
    let cinematicFrame = null;
    if (metaRevealCinematic?.active) {
      const palEarly = cosmosBg?.getPalette() ?? getWorldlinePalette(scrollPhase);
      cinematicFrame = applyMetaRevealCinematicFrame(
        performance.now() - metaRevealCinematic.startMs,
        palEarly
      );
    }

    const worldPhase =
      cosmosBg?.update({
        scrollPhase,
        pageProgress: scrollProgress.value,
        scrollY: scrollCurrentY,
        tubeAngle,
        dt,
        revealPulse: cinematicFrame?.cosmosPulse ?? 0
      }) ?? scrollPhase;
    const pal = cosmosBg?.getPalette() ?? getWorldlinePalette(worldPhase);

    if (sceneGrid) {
      const gridMats = Array.isArray(sceneGrid.material) ? sceneGrid.material : [sceneGrid.material];
      if (gridMats[0]?.color) gridMats[0].color.setHex(pal.top);
      if (gridMats[1]?.color) gridMats[1].color.setHex(pal.accent);
    }

    if (tubeContentGroup) {
      tubeContentGroup.position.y = -scrollCurrentY;
      for (let i = 0; i < tubeRowGroups.length; i++) {
        const baseRow = i % TUBE_ROWS;
        tubeRowGroups[i].rotation.y = tubeAngle * tubeRowSpeeds[baseRow];
      }
    }
    if (tubeStartSeam && tubeContentGroup) {
      updateTubeStartSeamAnchors(tubeStartSeam, tubeRowGroups, THREE, tubeContentGroup, {
        tubeRadius: TUBE_RADIUS,
        seamRadiusOutset: 0.05,
        tubeRows: TUBE_ROWS,
        getSeamPair: getTubeRowSeamArcanaPair
      });
      const seamLaserMix = props.metaTubeRevealed
        ? isMetaRevealCinematicBusy()
          ? (cinematicFrame?.seamLaserMix ?? 0)
          : 1
        : 0;
      updateTubeStartSeam(tubeStartSeam, pal.accent, queenCosmosTime, {
        laserMix: seamLaserMix,
        sealedAccentHex: META_TUBE_SEALED_SEAM_ACCENT
      });
    }

    if (centerQueen) {
      centerQueen.position.set(0, centerQueenOffsetY, 0);
      centerQueen.rotation.set(0, -tubeAngle, 0);
      if (queenRevealEyeBoost > 0.15) envMapFrame = 0;
      updateQueenEnvMap(renderer);
      animateQueenHalos(centerQueen, dt, queenCosmosTime);
    }
    if (queenMirrorMaterial) {
      updateQueenTarotPresence(queenMirrorMaterial, pal.accent, worldPhase, queenCosmosTime);
      if (queenRevealEyeBoost > 0) {
        queenMirrorMaterial.envMapIntensity += queenRevealEyeBoost * 1.35;
        queenMirrorMaterial.emissiveIntensity += queenRevealEyeBoost * 0.5;
      }
    }
    if (queenCoreLight) {
      queenCoreLight.color.setHex(pal.accent);
      queenCoreLight.intensity =
        1.45 + 0.35 * Math.sin(queenCosmosTime * 2.2) + queenRevealEyeBoost * 0.85;
    }
    if (queenCrownLight) {
      queenCrownLight.color.setHex(pal.top);
      queenCrownLight.intensity =
        0.95 + 0.25 * Math.sin(queenCosmosTime * 1.6 + 1) + queenRevealEyeBoost * 1.65;
    }
    if (queenSpot) queenSpot.color.setHex(pal.top);
    if (centerQueen) {
      centerQueen.traverse((obj) => {
        if (obj.name !== "queenHalo" || !obj.isMesh) return;
        /** @type {import('three').MeshBasicMaterial} */ (obj.material).color.setHex(pal.accent);
      });
    }

    if (cardOrbitLight) {
      cardOrbitLight.position.set(
        Math.cos(tubeAngle) * 5.5,
        1.8 + Math.sin(queenCosmosTime * 1.2) * 0.4,
        Math.sin(tubeAngle) * 5.5
      );
      cardOrbitLight.color.setHex(pal.accent);
      cardOrbitLight.intensity =
        1.55 + 0.4 * Math.sin(queenCosmosTime * 3.1) + cinematicOrbitBoost;
    }

    if (tubeContentGroup) {
      updateTarotCardLighting(THREE, tubeContentGroup, camera, tubeAngle, queenCosmosTime);
    }

    renderer.render(scene, camera);
  };
  tick(performance.now());
}

function openMetaTopic() {
  if (!props.metaTopicUnlocked) {
    return;
  }
  emit("open-meta");
}

function updateQueenEnvMap(renderer) {
  if (!centerQueen || !queenEnvCamera || !queenEnvTarget || !queenMirrorMaterial || !scene) return;
  envMapFrame += 1;
  if (mobile ? envMapFrame !== 1 : envMapFrame % 12 !== 1) return;

  centerQueen.getWorldPosition(queenEnvProbe);
  const wasQueenVisible = centerQueen.visible;
  const wasGridVisible = sceneGrid?.visible ?? true;
  centerQueen.visible = false;
  if (sceneGrid) sceneGrid.visible = false;
  queenEnvCamera.position.copy(queenEnvProbe);
  queenEnvCamera.update(renderer, scene);
  centerQueen.visible = wasQueenVisible;
  if (sceneGrid) sceneGrid.visible = wasGridVisible;

  if (!pmremGenerator || sceneTeardownDone) return;
  safeThreeDispose(queenPmremRT);
  queenPmremRT = pmremGenerator.fromCubemap(queenEnvTarget.texture);
  queenMirrorMaterial.envMap = queenPmremRT.texture;
  if (queenMirrorMaterial) queenMirrorMaterial.envMapIntensity = 2.85;
  queenMirrorMaterial.needsUpdate = true;
}

function syncTubeTopbarHeight() {
  const root = sectionRoot.value?.closest(".polis-wiki-root");
  const topbar = root?.querySelector(".topbar");
  if (!root || !topbar) return;
  const h = Math.ceil(topbar.getBoundingClientRect().height);
  root.style.setProperty("--wiki-topbar-h", `${h}px`);
}

function setTubeLayoutActive(active) {
  const root = sectionRoot.value?.closest(".polis-wiki-root");
  const host = sectionRoot.value?.closest(".polissh6-task-wiki-host");
  root?.classList.toggle("is-wiki-tube-active", active);
  host?.classList.toggle("is-wiki-tube-active", active);
  if (active) {
    syncTubeTopbarHeight();
    return;
  }
  if (typeof document !== "undefined") {
    document.body.classList.remove("wiki-tarot-reveal-open");
  }
}

function onWheel(event) {
  if (!props.finalSolved || revealOpen.value || isMetaRevealCinematicBusy()) return;
  event.preventDefault();
  scrollTargetY += event.deltaY * 0.002;
  spinVelocity += event.deltaY * 0.0018;
  if (event.deltaY < 0) naturalDir = -1;
  else if (event.deltaY > 0) naturalDir = 1;
}

function setDragSurfaceState(active) {
  if (!dragTarget) return;
  dragTarget.classList.toggle("is-dragging", active);
}

function isCoarsePointer() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

function getTapThresholdPx() {
  if (typeof window === "undefined") return 10;
  return isCoarsePointer() ? 26 : 10;
}

function getAxisThresholdPx() {
  if (typeof window === "undefined") return DRAG_AXIS_THRESHOLD_PX;
  return window.matchMedia("(pointer: coarse)").matches ? 10 : DRAG_AXIS_THRESHOLD_PX;
}

function endTubeDrag(e) {
  if (dragPointerId >= 0 && dragTarget?.hasPointerCapture(dragPointerId)) {
    dragTarget.releasePointerCapture(dragPointerId);
  }
  dragActive = false;
  dragPending = false;
  dragMode = "none";
  dragPointerId = -1;
  setDragSurfaceState(false);
  if (e) e.preventDefault();
}

/**
 * @param {number} clientX
 * @param {number} clientY
 * @returns {boolean}
 */
function tryOpenCardAt(clientX, clientY) {
  if (!props.finalSolved || revealOpen.value) return false;
  const cardIndex = pickTarotCard(clientX, clientY);
  if (cardIndex === null) return false;
  openTarotReveal(cardIndex, clientX, clientY);
  return true;
}

/**
 * @param {PointerEvent} e
 */
/**
 * @param {number} clientX
 * @param {number} clientY
 * @returns {number | null}
 */
function pickTarotCard(clientX, clientY) {
  const renderer = rendererRef.value;
  if (!renderer || !camera || !THREE || !tarotRaycaster || !tarotPointerNdc) return null;

  const visibleRoot = tubeContentGroup;
  if (!visibleRoot) return null;

  const rect = renderer.domElement.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;

  tarotPointerNdc.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1
  );
  tarotRaycaster.setFromCamera(tarotPointerNdc, camera);
  tarotRaycaster.params.Mesh = { threshold: 0.14 };

  visibleRoot.updateMatrixWorld(true);
  const hits = tarotRaycaster.intersectObject(visibleRoot, true);
  for (let i = 0; i < hits.length; i++) {
    let node = hits[i].object;
    while (node) {
      if (node.userData?.tarotCard) {
        return typeof node.userData.texIndex === "number" ? node.userData.texIndex : 0;
      }
      node = node.parent;
    }
  }
  return null;
}

/**
 * @param {number} cardIndex
 * @param {number} clientX
 * @param {number} clientY
 */
function openTarotReveal(cardIndex, clientX, clientY) {
  revealTitleFade.value =
    props.metaTubeRevealed && !readPolissh6MetaTubeFirstCardTitlePlayed();
  if (revealTitleFade.value) markPolissh6MetaTubeFirstCardTitlePlayed();

  revealCardIndex.value = cardIndex;
  revealOriginX.value = clientX;
  revealOriginY.value = clientY;
  revealOpen.value = true;
  canvasWrap.value?.classList.add("is-card-reveal");
}

function closeTarotReveal() {
  revealOpen.value = false;
  canvasWrap.value?.classList.remove("is-card-reveal");
}

function onTubePointerDown(e) {
  if (!props.finalSolved || revealOpen.value || isMetaRevealCinematicBusy()) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  dragPointerId = e.pointerId;
  dragPending = true;
  dragActive = false;
  dragMode = "none";
  tapHandledOnTouch = false;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  dragLastX = e.clientX;
  dragLastY = e.clientY;
}

/**
 * @param {PointerEvent} e
 */
function onTubePointerMove(e) {
  if (e.pointerId !== dragPointerId) return;

  const axisThreshold = getAxisThresholdPx();

  if (dragPending && !dragActive) {
    const dx0 = e.clientX - dragStartX;
    const dy0 = e.clientY - dragStartY;
    if (Math.hypot(dx0, dy0) < axisThreshold) return;

    dragPending = false;
    if (Math.abs(dy0) > Math.abs(dx0)) {
      dragMode = "scroll";
    } else {
      dragMode = "rotate";
      dragActive = true;
      setDragSurfaceState(true);
    }
    dragTarget?.setPointerCapture(e.pointerId);
  }

  if (dragMode === "scroll") {
    const dy = e.clientY - dragLastY;
    dragLastY = e.clientY;
    if (dy !== 0) {
      scrollTargetY += dy * SCROLL_DRAG_PER_PX;
      if (dy < 0) naturalDir = -1;
      else if (dy > 0) naturalDir = 1;
      e.preventDefault();
    }
    return;
  }

  if (!dragActive) return;

  const dx = e.clientX - dragLastX;
  dragLastX = e.clientX;
  if (dx === 0) return;

  tubeAngle += dx * DRAG_ROTATE_PER_PX;
  spinVelocity = dx * DRAG_SPIN_PER_PX;
  if (dx > 0) naturalDir = 1;
  else if (dx < 0) naturalDir = -1;

  e.preventDefault();
}

/**
 * @param {PointerEvent} e
 */
function finishPointerGesture(e) {
  if (e.pointerId !== dragPointerId) return;

  const dx = e.clientX - dragStartX;
  const dy = e.clientY - dragStartY;
  const dist = Math.hypot(dx, dy);
  const scrolled =
    dragMode === "scroll" && dist >= getAxisThresholdPx();
  const isTap = !dragActive && !scrolled && dist < getTapThresholdPx();

  endTubeDrag(e);

  if (tapHandledOnTouch) {
    tapHandledOnTouch = false;
    return;
  }

  if (!isCoarsePointer() && isTap) {
    if (tryOpenCardAt(e.clientX, e.clientY)) {
      suppressClickUntil = performance.now() + 450;
    }
  }
}

/**
 * @param {TouchEvent} e
 */
function onTubeTouchStart(e) {
  if (revealOpen.value || e.touches.length !== 1) return;
  const t = e.touches[0];
  touchTap = { id: t.identifier, x: t.clientX, y: t.clientY, moved: false };
}

/**
 * @param {TouchEvent} e
 */
function onTubeTouchMove(e) {
  if (!touchTap) return;
  const t = Array.from(e.touches).find((x) => x.identifier === touchTap.id);
  if (!t) return;
  if (Math.hypot(t.clientX - touchTap.x, t.clientY - touchTap.y) >= getTapThresholdPx()) {
    touchTap.moved = true;
  }
}

/**
 * @param {TouchEvent} e
 */
function onTubeTouchEnd(e) {
  if (!touchTap) return;
  const t = Array.from(e.changedTouches).find((x) => x.identifier === touchTap.id);
  const saved = touchTap;
  touchTap = null;
  if (!t) return;

  const dist = Math.hypot(t.clientX - saved.x, t.clientY - saved.y);
  if (!saved.moved && dist < getTapThresholdPx()) {
    if (tryOpenCardAt(t.clientX, t.clientY)) {
      tapHandledOnTouch = true;
      suppressClickUntil = performance.now() + 500;
      e.preventDefault();
    }
  }
}

function onTubePointerUp(e) {
  finishPointerGesture(e);
}

function onTubePointerCancel(e) {
  finishPointerGesture(e);
}

/**
 * @param {MouseEvent} e
 */
function onTubeClick(e) {
  if (performance.now() < suppressClickUntil) return;
  if (revealOpen.value || e.button !== 0) return;
  tryOpenCardAt(e.clientX, e.clientY);
}

function attachDragSurface(el) {
  const opts = { passive: false };
  el.addEventListener("pointerdown", onTubePointerDown, opts);
  el.addEventListener("pointermove", onTubePointerMove, opts);
  el.addEventListener("pointerup", onTubePointerUp, opts);
  el.addEventListener("pointercancel", onTubePointerCancel, opts);
  el.addEventListener("click", onTubeClick);
  el.addEventListener("touchstart", onTubeTouchStart, opts);
  el.addEventListener("touchmove", onTubeTouchMove, opts);
  el.addEventListener("touchend", onTubeTouchEnd, opts);
  el.addEventListener("touchcancel", onTubeTouchEnd, opts);
}

function detachDragSurface(el) {
  const opts = { passive: false };
  el.removeEventListener("pointerdown", onTubePointerDown, opts);
  el.removeEventListener("pointermove", onTubePointerMove, opts);
  el.removeEventListener("pointerup", onTubePointerUp, opts);
  el.removeEventListener("pointercancel", onTubePointerCancel, opts);
  el.removeEventListener("click", onTubeClick);
  el.removeEventListener("touchstart", onTubeTouchStart, opts);
  el.removeEventListener("touchmove", onTubeTouchMove, opts);
  el.removeEventListener("touchend", onTubeTouchEnd, opts);
  el.removeEventListener("touchcancel", onTubeTouchEnd, opts);
}

function bindTubeDrag() {
  unbindTubeDrag();

  const canvas = rendererRef.value?.domElement;
  const wrap = canvasWrap.value;
  dragTarget = canvas instanceof HTMLCanvasElement ? canvas : wrap;
  if (!dragTarget) return;

  dragTarget.style.touchAction = "none";
  attachDragSurface(dragTarget);
  dragCanvasEl = canvas instanceof HTMLCanvasElement ? canvas : null;

  if (wrap && wrap !== dragTarget) {
    wrap.style.touchAction = "none";
  }
}

function unbindTubeDrag() {
  if (dragTarget) detachDragSurface(dragTarget);
  touchTap = null;
  tapHandledOnTouch = false;
  dragCanvasEl = null;
  endTubeDrag();
  dragTarget = null;
}

function disposeScene() {
  if (sceneTeardownDone) return;
  sceneTeardownDone = true;

  cancelAnimationFrame(animationId);
  animationId = 0;
  resizeObserver?.disconnect();
  resizeObserver = null;

  if (queenMirrorMaterial) {
    queenMirrorMaterial.envMap = null;
    queenMirrorMaterial.needsUpdate = true;
  }

  safeThreeDispose(queenPmremRT);
  queenPmremRT = null;
  safeThreeDispose(pmremGenerator);
  pmremGenerator = null;
  safeThreeDispose(queenEnvTarget);
  queenEnvTarget = null;
  queenEnvCamera = null;

  try {
    cosmosBg?.dispose();
  } catch {
    /* ignore */
  }
  cosmosBg = null;

  loadedTextures.forEach((t) => safeThreeDispose(t));
  loadedTextures.length = 0;
  loadedLineTextures.forEach((t) => safeThreeDispose(t));
  loadedLineTextures.length = 0;

  cancelMetaRevealStartDelay();
  tubeTexturesRevealed = null;
  metaRevealCinematic = null;
  queenRevealEyeBoost = 0;
  cinematicOrbitBoost = 0;
  concealTintColor = null;
  metaCinematicActive.value = false;
  metaCinematicProgress.value = 0;
  metaCinematicFlash.value = 0;
  canvasWrap.value?.classList.remove("is-meta-reveal-cinematic");

  if (scene) {
    scene.traverse((obj) => {
      if (obj.geometry) safeThreeDispose(obj.geometry);
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => safeThreeDispose(m));
      }
    });
  }

  const renderer = rendererRef.value;
  if (renderer) {
    try {
      renderer.setAnimationLoop?.(null);
      renderer.dispose();
      renderer.domElement?.remove();
    } catch {
      /* ignore */
    }
  }
  rendererRef.value = null;

  scene = null;
  camera = null;
  tarotRaycaster = null;
  tarotPointerNdc = null;
  tubeContentGroup = null;
  tubeStartSeam = null;
  queenMirrorMaterial = null;
  queenEnvProbe = null;
  sceneGrid = null;
  centerQueen = null;
  queenCoreLight = null;
  queenCrownLight = null;
  queenSpot = null;
  cardOrbitLight = null;
  centerQueenOffsetY = 0;
  queenCosmosTime = 0;
  envMapFrame = 0;
  tubeRowGroups = [];
  THREE = null;
}

onMounted(async () => {
  const mountToken = ++sceneMountToken;
  wheelTarget = canvasHost.value;
  wheelTarget?.addEventListener("wheel", onWheel, { passive: false });

  try {await initScene(mountToken);} catch(e) {disposeScene(); if(canvasHost.value) canvasHost.value.textContent='3D 暂不可用，仍可使用下方按钮抽牌。'; console.warn(e); return;}
  if (!sceneMountActive(mountToken)) return;
  await nextTick();
  if (!sceneMountActive(mountToken)) return;
  setTubeLayoutActive(true);
  const topbar = sectionRoot.value?.closest(".polis-wiki-root")?.querySelector(".topbar");
  if (topbar) {
    topbarResizeObserver = new ResizeObserver(() => syncTubeTopbarHeight());
    topbarResizeObserver.observe(topbar);
  }
  if (sceneMountActive(mountToken)) {
    bindTubeDrag();
  }
});

watch(
  () => props.finalSolved,
  (solved) => {
    if (!solved && revealOpen.value) closeTarotReveal();
  }
);

onUnmounted(() => {
  sceneMountToken++;
  revealOpen.value = false;
  canvasWrap.value?.classList.remove("is-card-reveal");
  setTubeLayoutActive(false);
  topbarResizeObserver?.disconnect();
  topbarResizeObserver = null;
  wheelTarget?.removeEventListener("wheel", onWheel);
  wheelTarget = null;
  unbindTubeDrag();
  disposeScene();
});
</script>

<template>
  <section
    id="wiki-image-tube-view"
    ref="sectionRoot"
    class="wiki-image-tube-view"
    :aria-label="WIKI_IMAGE_TUBE_COPY.ariaLabel"
  >
    <div class="wiki-image-tube-view__sticky">
      <header v-if="false" class="wiki-image-tube-view__hud-bar">
        <button
          type="button"
          class="wiki-image-tube-view__back text-btn"
          :aria-label="WIKI_IMAGE_TUBE_COPY.back"
          @click="emit('home')"
        >
          <span class="wiki-image-tube-view__back-icon" aria-hidden="true">←</span>
          <span class="wiki-image-tube-view__back-label">返回</span>
        </button>
        <div class="wiki-image-tube-view__hud-text">
          <h1 class="wiki-image-tube-view__title">{{ WIKI_IMAGE_TUBE_COPY.title }}</h1>
          <p class="wiki-image-tube-view__hint">
            {{ WIKI_IMAGE_TUBE_COPY.hint }}
          </p>
        </div>
        <button
          type="button"
          class="wiki-image-tube-view__meta-btn"
          :class="{ 'is-locked': !metaTopicUnlocked }"
          :disabled="!metaTopicUnlocked"
          :aria-label="WIKI_IMAGE_TUBE_COPY.metaBeaconAria"
          :title="metaTopicUnlocked ? '' : '请先解锁终局（FINAL）'"
          @click="openMetaTopic"
        >
          <span class="wiki-image-tube-view__meta-btn-label">{{
            WIKI_IMAGE_TUBE_COPY.metaBeaconLabel
          }}</span>
          <span class="wiki-image-tube-view__meta-btn-hint">{{
            WIKI_IMAGE_TUBE_COPY.metaBeaconHint
          }}</span>
        </button>
      </header>
      <div
        ref="canvasWrap"
        class="wiki-image-tube-view__canvas-wrap"
        :class="{
          'is-meta-reveal-cinematic': metaCinematicActive,
          'is-final-locked': tubeFinalLocked
        }"
      >
        <div ref="canvasHost" class="wiki-image-tube-view__canvas-host" />
        <Transition name="wiki-meta-reveal-overlay">
          <div
            v-if="metaCinematicActive"
            class="wiki-meta-reveal-overlay"
            aria-live="polite"
            aria-busy="true"
            :aria-label="metaCinematicPhaseLabel"
          >
            <div
              class="wiki-meta-reveal-overlay__vignette"
              :style="{ opacity: metaCinematicVignette }"
              aria-hidden="true"
            />
            <div
              class="wiki-meta-reveal-overlay__flash"
              :style="{ opacity: metaCinematicFlash }"
              aria-hidden="true"
            />
            <div
              class="wiki-meta-reveal-overlay__ring"
              :style="{
                transform: `scale(${0.35 + metaCinematicRing * 1.65})`,
                opacity: 0.15 + metaCinematicRing * 0.85
              }"
              aria-hidden="true"
            />
            <div class="wiki-meta-reveal-overlay__scan" aria-hidden="true" />
            <div class="wiki-meta-reveal-overlay__copy">
              <p class="wiki-meta-reveal-overlay__kicker">{{ WIKI_IMAGE_TUBE_COPY.metaRevealTitle }}</p>
              <h2 class="wiki-meta-reveal-overlay__title">{{ metaCinematicPhaseLabel }}</h2>
              <p class="wiki-meta-reveal-overlay__hint">{{ WIKI_IMAGE_TUBE_COPY.metaRevealSkipHint }}</p>
            </div>
            <div
              class="wiki-meta-reveal-overlay__progress"
              role="progressbar"
              :aria-valuenow="Math.round(metaCinematicProgress * 100)"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span
                class="wiki-meta-reveal-overlay__progress-fill"
                :style="{ transform: `scaleX(${metaCinematicProgress})` }"
              />
            </div>
          </div>
        </Transition>
        <div
          v-if="tubeFinalLocked"
          class="wiki-image-tube-view__final-lock"
          role="dialog"
          aria-modal="true"
          :aria-label="WIKI_IMAGE_TUBE_COPY.finalLockAria"
        >
          <div class="wiki-image-tube-view__final-lock-card">
            <p class="wiki-image-tube-view__final-lock-msg">
              {{ WIKI_IMAGE_TUBE_COPY.finalLockMessage }}
            </p>
            <button
              type="button"
              class="wiki-image-tube-view__final-lock-exit"
              @click="emit('home')"
            >
              {{ WIKI_IMAGE_TUBE_COPY.finalLockExit }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <WikiTarotCardReveal
      :open="revealOpen"
      :card-index="revealCardIndex"
      :origin-x="revealOriginX"
      :origin-y="revealOriginY"
      :concealed="!metaTubeRevealed"
      :animate-title-fade="revealTitleFade"
      :asset-base-url="assetBaseUrl"
      @close="closeTarotReveal"
    />
  </section>
</template>
