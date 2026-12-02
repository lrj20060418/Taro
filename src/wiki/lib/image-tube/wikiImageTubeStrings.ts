/**
 * 天文台 HUD / META 揭晓动画叠层文案（改字在这里）。
 * 阶段切换时刻见 wikiMetaTubeRevealCinematic.ts（META_TUBE_REVEAL_*）。
 * 叠层绑定见 WikiImageTubeView.vue（metaCinematicPhaseLabel、metaRevealTitle 等）。
 */
export const WIKI_IMAGE_TUBE_COPY = {
  ariaLabel: "\u4e16\u754c\u7ebf\u89c2\u6d4b\u5929\u6587\u53f0",
  back: "\u2190 \u8fd4\u56de",
  title: "\u4e16\u754c\u7ebf\u89c2\u6d4b\u5929\u6587\u53f0",
  hint: "\u4e16\u754c\u7ebf\u6d6e\u73b0\u4e8eMETA\u540e",
  metaBeaconLabel: "META",
  metaBeaconHint: "\u56de\u5fc6\u6821\u5bf9",
  metaBeaconAria: "\u8fdb\u5165 META \u9898\u76ee",
  metaRevealTitle: "世界线天文台",
  metaRevealPhaseFlash: "最后一棋 · 赴约",
  metaRevealPhaseDissolve: "重塑回忆",
  metaRevealPhaseNames: "塔罗世界 · 显露",
  metaRevealPhaseFinale: "世界线观测天文台 · 校准完成",
  metaRevealSkipHint: "动画播放中…",
  finalLockMessage: "\u5b8c\u6210FINAL\u540e\u89e3\u9501\u6b64\u5185\u5bb9",
  finalLockExit: "\u9000\u51fa",
  finalLockAria: "\u5929\u6587\u53f0\u5185\u5bb9\u5c1a\u672a\u89e3\u9501"
};

export const WIKI_TAROT_REVEAL_COPY = {
  closeAria: "\u5173\u95ed\u5361\u724c",
  backdropAria: "\u5173\u95ed\u5e76\u8fd4\u56de\u4e16\u754c\u7ebf\u89c2\u6d4b\u5929\u6587\u53f0",
  universeTag: "\u5f02\u754c\u7ebf\u95ea\u73b0",
  frontFootLabel: "\u63d0\u793a",
  frontPlaceholder:
    "\u6b64\u5904\u5c06\u5c55\u793a\u8be5\u5361\u5728\u6b64\u4e16\u754c\u7ebf\u4e2d\u7684\u63d0\u793a\u4e0e\u89e3\u8bfb\uff08\u5f85\u8bbe\u7f6e\uff09\u2026",
  storyLead: "\u4e16\u754c\u7ebf\u5267\u60c5",
  storyPlaceholder:
    "\u6b64\u5904\u5c06\u4e66\u5199\u8be5\u724c\u5728\u6b64\u5f02\u754c\u7ebf\u4e2d\u7684\u5b8c\u6574\u5267\u60c5\u4e0e\u540e\u7eed\u5206\u652f\uff08\u5f85\u8bbe\u7f6e\uff09\u2026",
  flipToStoryAria: "\u7ffb\u9762\u67e5\u770b\u5267\u60c5",
  flipToFrontAria: "\u7ffb\u56de\u724c\u9762",
  openHint: "\u6309 Esc \u6216\u70b9\u51fb\u80cc\u666f\u5173\u95ed",
  concealedDialogTag: "\u672a\u89e3\u5c01",
  concealedStoryLead: "\u5c01\u5370\u4e4b\u724c",
  concealedStory:
    "\u89e3\u5f00 META \u5143\u9898\u540e\uff0c\u6b64\u5904\u5c06\u663e\u793a\u8be5\u724c\u7684\u771f\u540d\u4e0e\u5f02\u754c\u7ebf\u5267\u60c5\uff08\u5f85\u89e3\u5c01\uff09\u2026",
  concealedFrontPlaceholder:
    "\u89e3\u5f00 META \u5143\u9898\u540e\uff0c\u6b64\u5904\u5c06\u5c55\u793a\u8be5\u5361\u5728\u6b64\u4e16\u754c\u7ebf\u4e2d\u7684\u63d0\u793a\u4e0e\u89e3\u8bfb\uff08\u5f85\u89e3\u5c01\uff09\u2026"
};
