<script setup>
import { computed, ref, watch, onUnmounted } from "vue";
import {
  buildTarotCardSvg,
  buildTarotCardLinesSvg,
  getTarotCardMeta,
  getTarotStoryPlaceholder,
  tarotSvgToDataUrl
} from "@/wiki/lib/image-tube/tarotCardSvgs";
import { getTarotCardStory } from "@/wiki/lib/image-tube/wikiTarotCardStories";
import { formatTarotStoryForDisplay } from "@/wiki/lib/image-tube/wikiTarotCardStoryFormat";
import { WIKI_TAROT_REVEAL_COPY } from "@/wiki/lib/image-tube/wikiImageTubeStrings";

const props = defineProps({
  open: { type: Boolean, default: false },
  cardIndex: { type: Number, default: 0 },
  originX: { type: Number, default: 0 },
  originY: { type: Number, default: 0 },
  /** META 元题未解封：牌名/序号/SVG 均为问号 */
  concealed: { type: Boolean, default: false },
  /** 首次点开大卡：牌名 0.3s 淡入 */
  animateTitleFade: { type: Boolean, default: false },
  /** 与 PolisWikiApp `asset-base-url` 一致，用于 `./assets/...` → Takara */
  assetBaseUrl: { type: String, default: "" }
});

const emit = defineEmits(["close"]);

const isFlipped = ref(false);

/** 触屏手机/平板（无 hover + coarse pointer）：解锁大卡不渲染镭射；桌面鼠标保留 */
function isMobileTouchPrimaryDevice() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(hover: none) and (pointer: coarse)").matches;
}

const noHoloLaser = computed(() => isMobileTouchPrimaryDevice());
const showHoloLaser = computed(() => !props.concealed && !noHoloLaser.value);

const svgOpts = computed(() => ({ concealed: props.concealed }));

const meta = computed(() => getTarotCardMeta(props.cardIndex, svgOpts.value));
const colorSrc = computed(() => tarotSvgToDataUrl(buildTarotCardSvg(props.cardIndex, svgOpts.value)));
const linesSrc = computed(() => tarotSvgToDataUrl(buildTarotCardLinesSvg(props.cardIndex, svgOpts.value)));
const storyHtml = computed(() => {
  if (props.concealed) {
    return formatTarotStoryForDisplay(WIKI_TAROT_REVEAL_COPY.concealedStory, props.assetBaseUrl);
  }
  const story = getTarotCardStory(props.cardIndex);
  if (story) {
    return formatTarotStoryForDisplay(story, props.assetBaseUrl);
  }
  return formatTarotStoryForDisplay(
    getTarotStoryPlaceholder(props.cardIndex),
    props.assetBaseUrl
  );
});
const storyLead = computed(() =>
  props.concealed ? WIKI_TAROT_REVEAL_COPY.concealedStoryLead : WIKI_TAROT_REVEAL_COPY.storyLead
);

const shellStyle = computed(() => ({
  "--tarot-ox": `${props.originX}px`,
  "--tarot-oy": `${props.originY}px`,
  "--tarot-accent": meta.value.accent,
  "--tarot-accent2": meta.value.accent2,
  "--tarot-hue": String(meta.value.hue)
}));

/** 线条 SVG 作 luminance 蒙版，仅桌面端 holo-laser 使用 */
const cardArtStyle = computed(() =>
  showHoloLaser.value ? { "--tarot-lines-mask": `url("${linesSrc.value}")` } : {}
);

const dialogLabel = computed(() =>
  props.concealed
    ? `${meta.value.title} \u00b7 ${WIKI_TAROT_REVEAL_COPY.concealedDialogTag}`
    : `${meta.value.title} \u00b7 ${WIKI_TAROT_REVEAL_COPY.universeTag}`
);

const flipAria = computed(() =>
  isFlipped.value ? WIKI_TAROT_REVEAL_COPY.flipToFrontAria : WIKI_TAROT_REVEAL_COPY.flipToStoryAria
);

function toggleFlip() {
  isFlipped.value = !isFlipped.value;
}

function onKeydown(e) {
  if (e.key === "Escape" && props.open) emit("close");
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      isFlipped.value = false;
      document.addEventListener("keydown", onKeydown);
      document.body.classList.add("wiki-tarot-reveal-open");
    } else {
      document.removeEventListener("keydown", onKeydown);
      document.body.classList.remove("wiki-tarot-reveal-open");
    }
  },
  { immediate: true }
);

watch(
  () => props.cardIndex,
  () => {
    isFlipped.value = false;
  }
);

onUnmounted(() => {
  document.removeEventListener("keydown", onKeydown);
  document.body.classList.remove("wiki-tarot-reveal-open");
});
</script>

<template>
  <Teleport to="body">
    <Transition name="wiki-tarot-reveal">
      <div
        v-if="open"
        class="wiki-tarot-reveal"
        :class="{
          'wiki-tarot-reveal--concealed': concealed,
          'wiki-tarot-reveal--no-holo': noHoloLaser
        }"
        :style="shellStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="dialogLabel"
      >
        <button
          type="button"
          class="wiki-tarot-reveal__backdrop"
          :aria-label="WIKI_TAROT_REVEAL_COPY.backdropAria"
          @click="emit('close')"
        />

        <div class="wiki-tarot-reveal__cosmos" aria-hidden="true">
          <div class="wiki-tarot-reveal__rift" />
          <div class="wiki-tarot-reveal__burst" />
          <div class="wiki-tarot-reveal__stars" />
          <div class="wiki-tarot-reveal__ring wiki-tarot-reveal__ring--a" />
          <div class="wiki-tarot-reveal__ring wiki-tarot-reveal__ring--b" />
        </div>

        <div class="wiki-tarot-reveal__stage">
          <div class="wiki-tarot-reveal__flip-unit">
            <div
              class="wiki-tarot-reveal__flip-scene"
              :class="{ 'is-flipped': isFlipped }"
            >
              <div class="wiki-tarot-reveal__flip-inner">
                <div class="wiki-tarot-reveal__card-face wiki-tarot-reveal__card-face--front">
                  <div class="wiki-tarot-reveal__card-art" :style="cardArtStyle">
                    <!-- 解锁后镭射：衬在彩面 SVG 下层；仅桌面 -->
                    <div
                      v-if="showHoloLaser"
                      class="wiki-tarot-reveal__holo-laser"
                      aria-hidden="true"
                    />
                    <img
                      class="wiki-tarot-reveal__face"
                      :class="{ 'wiki-tarot-reveal__face--fade-in': animateTitleFade && !concealed }"
                      :src="colorSrc"
                      alt=""
                      width="200"
                      height="300"
                      draggable="false"
                    />
                  </div>
                </div>

                <div class="wiki-tarot-reveal__card-face wiki-tarot-reveal__card-face--back">
                  <header class="wiki-tarot-reveal__back-head">
                    <span class="wiki-tarot-reveal__num">{{ meta.num }}</span>
                    <h2
                      class="wiki-tarot-reveal__title"
                      :class="{ 'wiki-tarot-reveal__title--fade-in': animateTitleFade }"
                    >
                      {{ meta.title }}
                    </h2>
                    <p class="wiki-tarot-reveal__story-lead">{{ storyLead }}</p>
                  </header>
                  <div class="wiki-tarot-reveal__story-scroll">
                    <div
                      class="wiki-tarot-reveal__story-text wiki-tarot-reveal__story-text--rich"
                      v-html="storyHtml"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              class="wiki-tarot-reveal__flip-btn"
              :class="{ 'is-flipped': isFlipped }"
              :aria-label="flipAria"
              :aria-pressed="isFlipped"
              @click.stop="toggleFlip"
            >
              <!-- Icons8「翻转」路径，见 src/wiki/assets/icons/wiki-tarot-flip.svg -->
              <svg
                class="wiki-tarot-reveal__flip-icon"
                viewBox="0 0 50 50"
                width="22"
                height="22"
                aria-hidden="true"
              >
                <g
                  class="wiki-tarot-reveal__flip-icon-shadow"
                  transform="translate(1.25 1.25)"
                >
                  <path
                    fill="currentColor"
                    d="M 20 4 C 15.054688 4 11 8.054688 11 13 L 11 35.5625 L 5.71875 30.28125 L 4.28125 31.71875 L 11.28125 38.71875 L 12 39.40625 L 12.71875 38.71875 L 19.71875 31.71875 L 18.28125 30.28125 L 13 35.5625 L 13 13 C 13 9.144531 16.144531 6 20 6 L 31 6 L 31 4 Z M 38 10.59375 L 37.28125 11.28125 L 30.28125 18.28125 L 31.71875 19.71875 L 37 14.4375 L 37 37 C 37 40.855469 33.855469 44 30 44 L 19 44 L 19 46 L 30 46 C 34.945313 46 39 41.945313 39 37 L 39 14.4375 L 44.28125 19.71875 L 45.71875 18.28125 L 38.71875 11.28125 Z"
                  />
                </g>
                <path
                  fill="currentColor"
                  d="M 20 4 C 15.054688 4 11 8.054688 11 13 L 11 35.5625 L 5.71875 30.28125 L 4.28125 31.71875 L 11.28125 38.71875 L 12 39.40625 L 12.71875 38.71875 L 19.71875 31.71875 L 18.28125 30.28125 L 13 35.5625 L 13 13 C 13 9.144531 16.144531 6 20 6 L 31 6 L 31 4 Z M 38 10.59375 L 37.28125 11.28125 L 30.28125 18.28125 L 31.71875 19.71875 L 37 14.4375 L 37 37 C 37 40.855469 33.855469 44 30 44 L 19 44 L 19 46 L 30 46 C 34.945313 46 39 41.945313 39 37 L 39 14.4375 L 44.28125 19.71875 L 45.71875 18.28125 L 38.71875 11.28125 Z"
                />
              </svg>
            </button>
          </div>

          <p class="wiki-tarot-reveal__foot-hint">{{ WIKI_TAROT_REVEAL_COPY.openHint }}</p>
        </div>

        <button
          type="button"
          class="wiki-tarot-reveal__close"
          :aria-label="WIKI_TAROT_REVEAL_COPY.closeAria"
          @click="emit('close')"
        >
          &times;
        </button>
      </div>
    </Transition>
  </Teleport>
</template>
