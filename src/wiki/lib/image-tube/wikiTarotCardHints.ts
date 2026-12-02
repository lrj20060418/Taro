// @ts-nocheck
/**
 * PolisSH6 世界线观测天文台 · 牌底提示（大阿卡纳序号 0–21，与 #n 标注一致）
 * @type {readonly string[]}
 */
export const TAROT_TUBE_CARD_HINTS = [
  "第一张牌：20260401-DDCD",
  "◪20240209……约瑟夫问题……他手中剩的♦️牌？",//1
  "观测……踏入次元交汇的荧幕上",
  "何人铸成如此谜局",//3
  " ……和另一侧的谜局",
  "封底的秘密",//5
  "四组账号密码……",
  "……And Area C?",//7
  "纸上的箭头",
  "标题图片的秘密",//9
  "……和浩瀚星河的尾声",
  "街景……如何使用？",//11
  "在重踏故土的前奏",
  " ……也不止一处",//13
  "和另一种纸上的箭头",
  "实地任务……如何推理线索？",//15
  "Zoo小队……拼接卡片……再次输入",
  "……最后听首歌吧",//17
  "……不止一处。",
  "Area?",  //19
  "◪ 第n张牌的答案是第n号元素的元素符号，仅对唯一的n成立。",  
  "Post #0……The later one."  //21
];

/**
 * @param {number} index 大阿卡纳 0–21
 */
export function getTarotTubeCardHint(index) {
  const i = ((index % TAROT_TUBE_CARD_HINTS.length) + TAROT_TUBE_CARD_HINTS.length) % TAROT_TUBE_CARD_HINTS.length;
  return TAROT_TUBE_CARD_HINTS[i] ?? "";
}
