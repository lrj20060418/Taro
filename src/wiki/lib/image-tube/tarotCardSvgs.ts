// @ts-nocheck
import { getTarotTubeCardHint } from './wikiTarotCardHints'
import { getTarotCardStory } from './wikiTarotCardStories'

/** 大阿卡纳 22 张（程序化 SVG，无外链图片） */
const MAJOR_ARCANA = [  { num: "0", title: "愚者", glyph: "M100,118 L100,88 M88,100 L112,100 M76,168 Q100,148 124,168" },
  { num: "I", title: "魔术师", glyph: "M72,92 L128,92 M100,92 L100,200 M72,200 L128,200" },
  { num: "II", title: "女祭司", glyph: "M100,78 L100,210 M82,98 Q100,118 118,98 M82,190 Q100,170 118,190" },
  { num: "III", title: "皇后", glyph: "M100,82 L118,118 L100,154 L82,118 Z M100,154 L100,200" },
  { num: "IV", title: "皇帝", glyph: "M72,200 L128,200 M72,200 L72,92 L128,92 L128,200 M88,92 L88,72 L112,72 L112,92" },
  { num: "V", title: "教皇", glyph: "M100,76 L118,108 L100,140 L82,108 Z M88,140 L88,200 M112,140 L112,200" },
  { num: "VI", title: "恋人", glyph: "M82,108 Q100,88 118,108 Q100,128 82,108 M82,168 Q100,188 118,168" },
  { num: "VII", title: "战车", glyph: "M68,168 L132,168 M76,168 L76,108 L124,108 L124,168 M88,108 L88,92 L112,92 L112,108" },
  { num: "VIII", title: "力量", glyph: "M100,78 C120,98 120,138 100,158 C80,138 80,98 100,78 M72,178 L128,178" },
  { num: "IX", title: "隐者", glyph: "M100,76 L100,200 M88,92 L112,92 M76,200 L124,200" },
  { num: "X", title: "命运之轮", glyph: "M100,100 m-42,0 a42,42 0 1,0 84,0 a42,42 0 1,0 -84,0 M100,58 L100,142 M58,100 L142,100" },
  { num: "XI", title: "正义", glyph: "M76,88 L124,88 M76,200 L124,200 M88,88 L88,200 M112,88 L112,200 M100,118 L76,200 M100,118 L124,200" },
  { num: "XII", title: "倒吊人", glyph: "M100,78 L100,132 M100,100 L78,118 M100,100 L122,112 M88,200 L112,200" },
  { num: "XIII", title: "死神", glyph: "M100,95 m-22,0 a22,22 0 1,0 44,0 a22,22 0 1,0 -44,0 M58,125 L142,75 M142,125 L58,75" },
  { num: "XIV", title: "节制", glyph: "M88,110 L88,190 M112,110 L112,190 M88,150 L112,168 M112,132 L88,150" },
  { num: "XV", title: "魔鬼", glyph: "M100,82 L118,118 L100,138 L82,118 Z M88,138 L88,200 M112,138 L112,200 M76,200 L124,200" },
  { num: "XVI", title: "塔", glyph: "M82,200 L82,105 L118,105 L118,200 M100,72 L100,105 M68,88 L100,98 L132,82" },
  { num: "XVII", title: "星星", glyph: "M100,82 L106,104 L128,104 L110,118 L116,140 L100,126 L84,140 L90,118 L72,104 L94,104 Z" },
  { num: "XVIII", title: "月亮", glyph: "M92,108 Q115,95 108,138 Q82,138 92,108 M78,168 Q100,148 122,168" },
  { num: "XIX", title: "太阳", glyph: "M100,100 m-30,0 a30,30 0 1,0 60,0 a30,30 0 1,0 -60,0 M100,58 L100,72 M100,128 L100,142 M58,100 L72,100 M128,100 L142,100" },
  { num: "XX", title: "审判", glyph: "M100,78 L100,155 M72,155 L128,155 M62,120 L78,100 M138,120 L122,100" },
  { num: "XXI", title: "世界", glyph: "M100,100 m-42,0 a42,42 0 1,0 84,0 a42,42 0 1,0 -84,0 M100,118 L100,188 M88,188 L112,188" }
];

const CARD_ACCENTS = [
  "#e0c8f5",
  "#88c8f0",
  "#f5e8b8",
  "#f0b0d8",
  "#b8f0dc",
  "#f5d0a8",
  "#c8c0f5",
  "#d0f5b8",
  "#f5a8d0",
  "#a8d8f5",
  "#e0d4f8",
  "#b8f5e8",
  "#e8c0f0",
  "#a0c8e8",
  "#f0e0b0",
  "#d8a8c8",
  "#b0e8d8",
  "#c8b8f5",
  "#f5c8a8",
  "#98d8f0",
  "#e0c8e8",
  "#c0f0d0"
];

const CARD_HUES = [
  278, 210, 42, 320, 158, 24, 248, 88, 340, 195, 265, 172, 290, 205, 38, 315, 150, 260, 220, 45, 280, 165
];

/** 管体每行 11 张，两行共 22 张构成一副 */
export const TUBE_ROW_ARCANA_COUNT = 11;

/** 环管两行牌序（左→右）：上行 + 下行 */
export const TUBE_ARCANA_RING_ORDER = [
  20, 0, 9, 13, 21, 1, 15, 11, 8, 14, 19,
  7, 5, 18, 3, 4, 16, 2, 6, 12, 10, 17
];

/**
 * 环管列：视觉从左到右（col 0 在左）
 * @param {number} col 原始列 0..n-1
 * @param {number} colCount
 */
export function tubeColLeftToRight(col, colCount = TUBE_ROW_ARCANA_COUNT) {
  return ((colCount - 1 - col) % colCount + colCount) % colCount;
}

/**
 * @param {number} baseRow 管体层索引 mod TUBE_ROWS
 * @param {number} col 列 0..TUBE_ROW_ARCANA_COUNT-1（左→右，与 TUBE_ARCANA_RING_ORDER 一致）
 */
export function getTubeArcanaIndex(baseRow, col) {
  const c = ((col % TUBE_ROW_ARCANA_COUNT) + TUBE_ROW_ARCANA_COUNT) % TUBE_ROW_ARCANA_COUNT;
  const slot = (baseRow % 2) * TUBE_ROW_ARCANA_COUNT + c;
  return TUBE_ARCANA_RING_ORDER[slot];
}

/** 各行环缝两侧牌面：偶数层 20|19，奇数层 7|17 */
export function getTubeRowSeamArcanaPair(baseRow) {
  return baseRow % 2 === 0 ? [20, 19] : [7, 17];
}

/**
 * @param {number} index
 * @returns {string}
 */
export function getTarotAccent(index) {
  return CARD_ACCENTS[index % CARD_ACCENTS.length];
}

/**
 * @param {number} index
 */
/** 未解 META 前牌面/大卡用的占位元数据 */
export function getTarotConcealedMeta(index) {
  const i = ((index % TAROT_CARD_COUNT) + TAROT_CARD_COUNT) % TAROT_CARD_COUNT;
  return {
    index: i,
    num: "?",
    title: "？？？",
    accent: "#c4bdd8",
    accent2: "#9a92b8",
    hue: CARD_HUES[i % CARD_HUES.length],
    concealed: true
  };
}

/**
 * @param {number} index
 * @param {{ concealed?: boolean }} [options]
 */
export function getTarotCardMeta(index, options = {}) {
  if (options.concealed) return getTarotConcealedMeta(index);
  const i = ((index % TAROT_CARD_COUNT) + TAROT_CARD_COUNT) % TAROT_CARD_COUNT;
  const card = MAJOR_ARCANA[i];
  return {
    index: i,
    num: card.num,
    title: card.title,
    accent: getTarotAccent(i),
    accent2: CARD_ACCENTS[(i + 4) % CARD_ACCENTS.length],
    hue: CARD_HUES[i % CARD_HUES.length],
    concealed: false
  };
}

/**
 * 管面 / 大卡牌底提示（大阿卡纳序号 0–21）
 * @param {number} index
 */
export function getTarotCardHintPlaceholder(index) {
  const hint = getTarotTubeCardHint(index);
  return hint || "此处将展示该牌在此世界线中的提示与解读（待设置）…";
}

/** META 未解封：正方形沿对角线分成黑白两三角 */
const CONCEALED_SEAL_SQUARE = { x: 68, y: 96, size: 64 };

/**
 * @param {string} stroke
 * @param {{ strokeWidth: number, strokeOpacity: number, diagonalSw: number }} style
 * @param {'color' | 'lines'} mode color=牌面色；lines=镭射蒙版（暗部纯黑不挂彩）
 */
function buildConcealedSealArtMarkup(stroke, style, mode = "color") {
  const { glyphDy } = CARD_FACE_LAYOUT;
  const { x, y, size } = CONCEALED_SEAL_SQUARE;
  const x2 = x + size;
  const y2 = y + size;
  /** 对角线 TR→BL：左上白、右下黑 */
  const triLight = `M ${x},${y} L ${x2},${y} L ${x},${y2} Z`;
  const triDark = `M ${x2},${y} L ${x2},${y2} L ${x},${y2} Z`;
  const fillLight = mode === "lines" ? "#ffffff" : "#ffffff";
  const fillDark = mode === "lines" ? "#000000" : "#08080c";
  const lightOp = 0.8;
  const darkOp = 1;

  return `
  <g transform="translate(0,${glyphDy})">
    <path d="${triLight}" fill="${fillLight}" opacity="${lightOp}"/>
    <path d="${triDark}" fill="${fillDark}" opacity="${darkOp}"/>
    <rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2" fill="none" stroke="${stroke}" stroke-width="${style.strokeWidth}" stroke-linejoin="miter" opacity="${style.strokeOpacity}"/>
    <line x1="${x2}" y1="${y}" x2="${x}" y2="${y2}" stroke="${stroke}" stroke-width="${style.diagonalSw}" stroke-linecap="square" opacity="${style.strokeOpacity}"/>
  </g>`;
}

/** 牌面：序号 / 纹样 / 牌名 / 底栏提示（viewBox 0 0 200 300） */
const CARD_FACE_LAYOUT = {
  numY: 52,
  glyphDy: -20,
  artCy: 128,
  artR: 36,
  titleY: 210
};

const HINT_BOX_X = 11;
const HINT_BOX_W = 178;
/** 提示框底边不超过此 y（viewBox 内框线内缘） */
const HINT_BOX_MAX_BOTTOM = 288;

/**
 * @param {number} len
 */
function getHintBoxLayout(len) {
  const gapBelowTitle = 10;
  let boxH;
  let fontPx;
  let pad;
  let lineHeight;
  if (len > 52) {
    boxH = 100;
    fontPx = 11.5;
    pad = "7px 10px";
    lineHeight = 1.48;
  } else if (len > 36) {
    boxH = 90;
    fontPx = 12;
    pad = "7px 9px";
    lineHeight = 1.48;
  } else if (len > 24) {
    boxH = 82;
    fontPx = 12.5;
    pad = "7px 9px";
    lineHeight = 1.5;
  } else {
    boxH = 70;
    fontPx = 14;
    pad = "6px 8px";
    lineHeight = 1.45;
  }
  let boxY = CARD_FACE_LAYOUT.titleY + gapBelowTitle;
  if (boxY + boxH > HINT_BOX_MAX_BOTTOM) {
    boxY = Math.max(CARD_FACE_LAYOUT.titleY + 6, HINT_BOX_MAX_BOTTOM - boxH);
  }
  return { boxY, boxH, fontPx, pad, lineHeight };
}

/**
 * @param {string} glyphPath
 * @param {string} accent
 * @param {string} accent2
 * @param {{ strokeWidth: number, strokeOpacity: number, ringOpacity: number, dotOpacity: number, ringSw: number }} style
 */
function buildCardArtGroupMarkup(glyphPath, accent, accent2, style) {
  const { glyphDy, artCy, artR } = CARD_FACE_LAYOUT;
  return `
  <g transform="translate(0,${glyphDy})">
    <g fill="none" stroke="${accent}" stroke-width="${style.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${style.strokeOpacity}">
      <path d="${glyphPath}"/>
    </g>
    <circle cx="100" cy="${artCy}" r="${artR}" fill="none" stroke="${accent2}" stroke-width="${style.ringSw}" opacity="${style.ringOpacity}"/>
    <circle cx="100" cy="${artCy}" r="6" fill="${accent}" opacity="${style.dotOpacity}"/>
  </g>`;
}

/**
 * @param {string} raw
 */
function escapeSvgText(raw) {
  return String(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const CARD_FACE_TITLE_FONT =
  "'Noto Serif SC','Source Han Serif SC','Microsoft YaHei',serif";

/** 彩色层：牌名（镭射在彩面下层时由本层显示文字） */
function buildCardFaceTitleMarkup(title, accent, accent2, concealed = false) {
  const y = CARD_FACE_LAYOUT.titleY;
  const len = String(title).length;
  const fs = concealed ? 16 : len > 4 ? 16 : 17;
  const ls = concealed ? "" : ' letter-spacing="0.08em"';
  const text = escapeSvgText(title);
  return `<text x="100" y="${y}" text-anchor="middle" fill="#f2efff" font-family="${CARD_FACE_TITLE_FONT}" font-size="${fs}" font-weight="500" opacity="0.94"${ls} style="paint-order:stroke fill" stroke="${accent2}" stroke-width="0.35">${text}</text>`;
}

/** 彩色层：罗马序号 */
function buildCardFaceNumMarkup(num, accent, concealed = false) {
  const y = CARD_FACE_LAYOUT.numY;
  const fs = concealed ? 18 : 18;
  return `<text x="100" y="${y}" text-anchor="middle" fill="${accent}" font-family="Georgia,serif" font-size="${fs}" font-weight="700" opacity="0.96">${escapeSvgText(num)}</text>`;
}

/** 线条层：牌名蒙版（供镭射 luminance 拾取） */
function buildCardFaceTitleLinesMarkup(title, concealed = false) {
  const y = CARD_FACE_LAYOUT.titleY;
  const len = String(title).length;
  const fs = concealed ? 16 : len > 4 ? 16 : 17;
  const ls = concealed ? "" : ' letter-spacing="0.08em"';
  const text = escapeSvgText(title);
  return `<text x="100" y="${y}" text-anchor="middle" fill="#fff" font-family="${CARD_FACE_TITLE_FONT}" font-size="${fs}" font-weight="500"${ls}>${text}</text>`;
}

/** 线条层：序号蒙版 */
function buildCardFaceNumLinesMarkup(num, concealed = false) {
  const y = CARD_FACE_LAYOUT.numY;
  const fs = concealed ? 18 : 18;
  return `<text x="100" y="${y}" text-anchor="middle" fill="#fff" font-family="Georgia,serif" font-size="${fs}" font-weight="700">${escapeSvgText(num)}</text>`;
}

/**
 * 牌面底部提示区（绘在 SVG 内，随卡牌缩放）
 * @param {number} index
 * @param {string} accent
 * @param {string} accent2
 */
function buildCardBottomHintMarkup(index, accent, accent2) {
  const hintRaw = getTarotCardHintPlaceholder(index);
  const hint = escapeSvgText(hintRaw);
  const len = hintRaw.length;
  const { boxY, boxH, fontPx, pad, lineHeight } = getHintBoxLayout(len);
  const innerY = boxY + 5;
  const innerH = boxH - 10;
  const foY = boxY + 5;
  const foH = boxH - 10;
  const innerX = HINT_BOX_X + 4;
  const innerW = HINT_BOX_W - 8;
  const foX = HINT_BOX_X + 4;
  const foW = HINT_BOX_W - 8;
  return `
  <rect x="${HINT_BOX_X}" y="${boxY}" width="${HINT_BOX_W}" height="${boxH}" rx="6" fill="rgba(4,2,12,0.82)" stroke="${accent}" stroke-width="1.35" opacity="0.98"/>
  <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="4" fill="rgba(255,255,255,0.04)" stroke="${accent2}" stroke-width="0.85" opacity="0.72"/>
  <foreignObject x="${foX}" y="${foY}" width="${foW}" height="${foH}">
    <div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:${pad};"><p style="margin:0;font:700 ${fontPx}px/${lineHeight} 'Noto Serif SC','Microsoft YaHei',Georgia,serif;color:#f4f2ff;text-align:center;letter-spacing:0.03em;word-break:break-word;overflow-wrap:break-word;line-height:${lineHeight};text-shadow:0 1px 2px rgba(0,0,0,0.9),0 0 6px rgba(255,255,255,0.28);">${hint}</p></div>
  </foreignObject>`;
}

/** 线条层底部提示框（供镭射层拾取轮廓） */
function buildCardBottomHintLinesMarkup(index) {
  const len = getTarotCardHintPlaceholder(index).length;
  const { boxY, boxH } = getHintBoxLayout(len);
  const innerX = HINT_BOX_X + 4;
  const innerW = HINT_BOX_W - 8;
  const innerY = boxY + 4;
  const innerH = boxH - 8;
  return `
  <rect x="${HINT_BOX_X}" y="${boxY}" width="${HINT_BOX_W}" height="${boxH}" rx="6" fill="none" stroke="#fff" stroke-width="2"/>
  <rect x="${innerX}" y="${innerY}" width="${innerW}" height="${innerH}" rx="4" fill="none" stroke="#fff" stroke-width="1.1" opacity="0.85"/>`;
}

/**
 * 大卡背面剧情（见 wikiTarotCardStories.js；无正文时回退占位）
 * @param {number} index
 */
export function getTarotStoryPlaceholder(index) {
  const story = getTarotCardStory(index)
  if (story) return story
  const { num, title } = getTarotCardMeta(index)
  return `\u3010${title}\u00b7${num}\u3011\n\n\u6b64\u5904\u5c06\u4e66\u5199\u8be5\u724c\u5728\u6b64\u5f02\u754c\u7ebf\u4e2d\u7684\u5b8c\u6574\u5267\u60c5\u4e0e\u540e\u7eed\u5206\u652f\uff08\u5f85\u8bbe\u7f6e\uff09\u2026`
}

/**
 * @param {string} svg
 */
export function tarotSvgToDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * META 未解封前的问号牌面（色相仍随 index 变化，符号与文案隐藏）
 * @param {number} index
 * @returns {string}
 */
export function buildTarotConcealedCardSvg(index) {
  const i = index % MAJOR_ARCANA.length;
  const hue = CARD_HUES[i % CARD_HUES.length];
  const accent = "#c4bdd8";
  const accent2 = "#9a92b8";
  const sat = 26;
  const sat2 = 22;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="200" height="300">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="hsl(${hue},${sat}%,22%)"/>
      <stop offset="55%" stop-color="hsl(${hue},${sat2}%,14%)"/>
      <stop offset="100%" stop-color="hsl(${(hue + 40) % 360},24%,9%)"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="52%" r="48%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.12"/>
      <stop offset="70%" stop-color="${accent2}" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="frame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="50%" stop-color="${accent2}"/>
      <stop offset="100%" stop-color="#8a8498"/>
    </linearGradient>
  </defs>
  <rect width="200" height="300" rx="12" fill="url(#bg)"/>
  <rect width="200" height="300" rx="12" fill="url(#glow)"/>
  <rect x="10" y="10" width="180" height="280" rx="8" fill="none" stroke="url(#frame)" stroke-width="2.5" opacity="0.82"/>
  <rect x="18" y="18" width="164" height="264" rx="4" fill="none" stroke="${accent}" stroke-width="1" opacity="0.45"/>
  ${buildCardFaceNumMarkup("?", accent, true)}
  ${buildConcealedSealArtMarkup("#c8c2dc", {
    strokeWidth: 2.4,
    strokeOpacity: 0.88,
    diagonalSw: 1.35
  })}
  ${buildCardFaceTitleMarkup("？？？", accent, accent2, true)}
  ${buildCardBottomHintMarkup(index, accent, accent2)}
</svg>`;
}

/**
 * @param {number} index
 * @returns {string}
 */
export function buildTarotConcealedCardLinesSvg(index) {
  void index;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="200" height="300">
  <rect width="200" height="300" fill="#000"/>
  <rect x="10" y="10" width="180" height="280" rx="8" fill="none" stroke="#fff" stroke-width="2.8"/>
  <rect x="18" y="18" width="164" height="264" rx="4" fill="none" stroke="#fff" stroke-width="1.4"/>
  ${buildCardFaceNumLinesMarkup("?", true)}
  ${buildCardFaceTitleLinesMarkup("？？？", true)}
  ${buildConcealedSealArtMarkup("#ffffff", {
    strokeWidth: 3.2,
    strokeOpacity: 1,
    diagonalSw: 1.5
  }, "lines")}
  ${buildCardBottomHintLinesMarkup(index)}
</svg>`;
}

/**
 * 主牌面（饱和度略降，背景仍保持明亮层次）
 * @param {number} index
 * @param {{ concealed?: boolean }} [options]
 * @returns {string}
 */
export function buildTarotCardSvg(index, options = {}) {
  if (options.concealed) return buildTarotConcealedCardSvg(index);
  const card = MAJOR_ARCANA[index % MAJOR_ARCANA.length];
  const accent = getTarotAccent(index);
  const accent2 = CARD_ACCENTS[(index + 4) % CARD_ACCENTS.length];
  const hue = CARD_HUES[index % CARD_HUES.length];
  const sat = 46;
  const sat2 = 42;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="200" height="300">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="hsl(${hue},${sat}%,30%)"/>
      <stop offset="55%" stop-color="hsl(${hue},${sat2}%,17%)"/>
      <stop offset="100%" stop-color="hsl(${(hue + 40) % 360},38%,11%)"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="52%" r="48%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/>
      <stop offset="70%" stop-color="${accent2}" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="frame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="50%" stop-color="${accent2}"/>
      <stop offset="100%" stop-color="#9a8ad8"/>
    </linearGradient>
  </defs>
  <rect width="200" height="300" rx="12" fill="url(#bg)"/>
  <rect width="200" height="300" rx="12" fill="url(#glow)"/>
  <rect x="10" y="10" width="180" height="280" rx="8" fill="none" stroke="url(#frame)" stroke-width="2.5" opacity="0.9"/>
  <rect x="18" y="18" width="164" height="264" rx="4" fill="none" stroke="${accent}" stroke-width="1" opacity="0.55"/>
  ${buildCardFaceNumMarkup(card.num, accent)}
  ${buildCardArtGroupMarkup(card.glyph, accent, accent2, {
    strokeWidth: 2.8,
    strokeOpacity: 0.35,
    ringSw: 0.9,
    ringOpacity: 0.4,
    dotOpacity: 0.5
  })}
  ${buildCardFaceTitleMarkup(card.title, accent, accent2)}
  ${buildCardBottomHintMarkup(index, accent, accent2)}
</svg>`;
}

/**
 * 线条蒙版层（用于镭射 shader 叠加）
 * @param {number} index
 * @param {{ concealed?: boolean }} [options]
 * @returns {string}
 */
export function buildTarotCardLinesSvg(index, options = {}) {
  if (options.concealed) return buildTarotConcealedCardLinesSvg(index);
  const card = MAJOR_ARCANA[index % MAJOR_ARCANA.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="200" height="300">
  <rect width="200" height="300" fill="#000"/>
  <rect x="10" y="10" width="180" height="280" rx="8" fill="none" stroke="#fff" stroke-width="2.8"/>
  <rect x="18" y="18" width="164" height="264" rx="4" fill="none" stroke="#fff" stroke-width="1.4"/>
  ${buildCardFaceNumLinesMarkup(card.num, false)}
  ${buildCardFaceTitleLinesMarkup(card.title, false)}
  ${buildCardArtGroupMarkup(card.glyph, "#fff", "#fff", {
    strokeWidth: 3.6,
    strokeOpacity: 1,
    ringSw: 1.6,
    ringOpacity: 1,
    dotOpacity: 1
  })}
  ${buildCardBottomHintLinesMarkup(index)}
</svg>`;
}

export const TAROT_CARD_COUNT = MAJOR_ARCANA.length;

/** 轻量纸面牌：纯 SVG 文字，在页面和导出图片中保持一致。 */
export function buildPaperTarotCardSvg(index) {
 const i=((index%22)+22)%22, card=MAJOR_ARCANA[i];
 const hint=getTarotCardHintPlaceholder(i);
 const lines=Array.from(hint).reduce((rows,ch,n)=>{if(n%12===0) rows.push(''); rows[rows.length-1]+=ch;return rows;},[]);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" viewBox="0 0 200 300">
 <rect width="200" height="300" rx="5" fill="#f5f9fa"/>
 <path d="M13 285V99a87 87 0 0 1 174 0v186Z" fill="#e6eff3" stroke="#9fbcc9" stroke-width=".8"/>
 <path d="M21 277V100a79 79 0 0 1 158 0v177Z" fill="none" stroke="#b9d0da" stroke-width=".6"/>
 <text x="100" y="49" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#426d81">${card.num}</text>
 <circle cx="100" cy="136" r="43" fill="#f5f9fa" stroke="#bbd0da" stroke-width=".6"/>
 <g transform="translate(25 40) scale(.75)" fill="none" stroke="#436f83" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${'<path d="'+card.glyph+'"/>'}</g>
 <text x="100" y="227" text-anchor="middle" font-family="SimSun,serif" font-size="19" fill="#244757">${escapeSvgText(card.title)}</text>
 ${lines.slice(0,3).map((line,j)=>'<text x="100" y="'+(249+j*13)+'" text-anchor="middle" font-family="SimSun,serif" font-size="9" fill="#587583">'+escapeSvgText(line)+'</text>').join('')}
 </svg>`;
}
