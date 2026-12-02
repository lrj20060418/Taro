// @ts-nocheck
/** 世界线观测天文台 META 解封首次揭晓时间轴（毫秒） */

/** 进入天文台后、揭晓动画开始前的停顿，便于玩家看清封存态牌阵 */
export const META_TUBE_REVEAL_START_DELAY_MS = 1500;

export const META_TUBE_REVEAL_DURATION_MS = 4200;
export const META_TUBE_HINT_STAGGER_MS = 58;
export const META_TUBE_SEALED_SEAM_ACCENT = 0x5c4a78;

/**
 * @param {number} t
 */
export function clamp01(t) {
  return Math.max(0, Math.min(1, t));
}

/**
 * @param {number} t
 */
export function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * @param {number} t
 */
export function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * @param {number} t
 */
export function easeOutExpo(t) {
  const x = clamp01(t);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

/**
 * @param {number} elapsedMs
 */
export function getMetaTubeRevealFrame(elapsedMs) {
  const progress = clamp01(elapsedMs / META_TUBE_REVEAL_DURATION_MS);
  const done = elapsedMs >= META_TUBE_REVEAL_DURATION_MS;

  const flashIn = easeOutExpo(clamp01(elapsedMs / 420));
  const flashHold = 1 - easeOutCubic(clamp01((elapsedMs - 380) / 520));
  const flash = flashIn * Math.max(0.12, flashHold);

  const ringOpen = easeOutCubic(clamp01((elapsedMs - 120) / 1500));
  const vignette = 0.92 - easeOutCubic(clamp01((elapsedMs - 500) / 2200)) * 0.62;

  const dissolve = easeInOutCubic(clamp01((elapsedMs - 620) / 2500));
  const peel = easeOutCubic(clamp01((dissolve - 0.08) / 0.82));

  const hintWaveT = clamp01((elapsedMs - 880) / 2900);

  const queenPulseA = clamp01(Math.sin(Math.PI * clamp01((elapsedMs - 680) / 720)));
  const queenPulseB =
    clamp01(Math.sin(Math.PI * clamp01((elapsedMs - 2680) / 820))) * (1 - progress * 0.4);
  const queenEye = Math.max(queenPulseA, queenPulseB);

  const cosmosPulse =
    clamp01(Math.sin(Math.PI * clamp01((elapsedMs - 80) / 1100))) * (1 - progress * 0.25) +
    flash * 0.45;

  const seamLaserMix = easeOutCubic(clamp01((elapsedMs - 360) / 2400));

  const finale = easeOutCubic(clamp01((elapsedMs - 3520) / 520));
  const scanSweep = clamp01(Math.sin(Math.PI * clamp01((elapsedMs - 1400) / 1800)));

  let phase = "flash";
  if (elapsedMs >= 620) phase = "dissolve";
  if (elapsedMs >= 880) phase = "names";
  if (elapsedMs >= 3520) phase = "finale";

  return {
    u: progress,
    progress,
    dissolve,
    peel,
    queenEye,
    hintWaveT,
    cosmosPulse,
    seamLaserMix,
    flash,
    ringOpen,
    vignette,
    finale,
    scanSweep,
    phase,
    done
  };
}

/**
 * @param {number} hintWaveT
 * @param {number} orderIndex
 * @param {number} total
 */
export function getMetaTubeHintRevealForCard(hintWaveT, orderIndex, total) {
  if (total < 1) return 0;
  const start = (orderIndex / Math.max(1, total - 1)) * 0.68;
  const local = (hintWaveT - start) / 0.32;
  return easeOutCubic(local);
}

/**
 * @param {number} sealedHex
 * @param {number} accentHex
 * @param {number} mix
 */
export function lerpSeamAccentHex(sealedHex, accentHex, mix) {
  const m = clamp01(mix);
  const sr = (sealedHex >> 16) & 255;
  const sg = (sealedHex >> 8) & 255;
  const sb = sealedHex & 255;
  const ar = (accentHex >> 16) & 255;
  const ag = (accentHex >> 8) & 255;
  const ab = accentHex & 255;
  const r = Math.round(sr + (ar - sr) * m);
  const g = Math.round(sg + (ag - sg) * m);
  const b = Math.round(sb + (ab - sb) * m);
  return (r << 16) | (g << 8) | b;
}
