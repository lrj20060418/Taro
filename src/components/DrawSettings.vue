<script setup>
defineProps({ count: Number, reverse: Boolean });
const emit = defineEmits(['update:count', 'update:reverse']);
</script>

<template>
  <div class="draw-settings">
    <fieldset class="reading-modes" :class="{ 'is-three': count === 3 }">
      <legend class="visually-hidden">选择牌阵</legend>
      <label v-for="n in [1, 3]" :key="n" class="reading-mode">
        <input type="radio" name="reading-mode" :value="n" :checked="count === n" @change="emit('update:count', n)">
        <span class="mode-paper" aria-hidden="true" />
        <span class="mode-symbol" :class="{ 'mode-symbol--three': n === 3 }" aria-hidden="true"><i v-for="i in n" :key="i" /></span>
        <span class="mode-copy"><b>{{ n === 1 ? '单张' : '三张' }}</b><small>{{ n === 1 ? '此刻的一句' : '过去 · 现在 · 未来' }}</small></span>
      </label>
    </fieldset>
    <label class="reverse-setting">
      <span>包含逆位<small>从另一个角度阅读</small></span>
      <input type="checkbox" :checked="reverse" @change="emit('update:reverse', $event.target.checked)">
      <span class="reverse-switch" aria-hidden="true"><i /></span>
    </label>
  </div>
</template>

<style scoped>
.draw-settings{--setting-ease:cubic-bezier(.22,1,.36,1);--setting-time:260ms;grid-column:1/-1;grid-row:1;width:100%;color:#244757}
.visually-hidden,.reading-mode input,.reverse-setting input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.reading-modes{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0;padding:0 0 12px;border:0;border-bottom:1px solid #acc3cf70;min-inline-size:0}
.reading-modes:after{content:'';position:absolute;left:0;bottom:-1px;width:calc(50% - 4px);height:2px;background:#356b82;transform-origin:left;transition:transform var(--setting-time) var(--setting-ease)}
.reading-modes.is-three:after{transform:translateX(calc(100% + 8px))}
.reading-mode{position:relative;isolation:isolate;display:flex;gap:15px;align-items:center;padding:16px 14px;min-height:86px;cursor:pointer}
.mode-paper{position:absolute;inset:0;z-index:-1;border-radius:3px 14px 3px 3px;background:#f7fafbc9;opacity:0;transform:translateY(3px);transition:opacity var(--setting-time) ease,transform var(--setting-time) var(--setting-ease)}
.reading-mode input:checked~.mode-paper{opacity:1;transform:translateY(0)}
.reading-mode input:focus-visible~.mode-paper{opacity:1;outline:2px solid #356b82;outline-offset:3px}
.mode-copy{display:flex;flex-direction:column;gap:7px;min-width:0}.mode-copy b{font:20px/1.2 'Songti SC','SimSun',serif;letter-spacing:.12em;font-weight:400}.mode-copy small{font-size:10px;line-height:1.5;color:#587583;white-space:nowrap}
.mode-symbol{position:relative;display:block;width:42px;height:43px;flex:0 0 42px;color:#7897a7;transition:color var(--setting-time) ease}
.mode-symbol i{position:absolute;width:23px;height:35px;left:9px;top:4px;border:1px solid currentColor;border-radius:8px 8px 1px 1px;background:#e7eff3;transform-origin:50% 90%;transition:transform var(--setting-time) var(--setting-ease),background var(--setting-time) ease}
.mode-symbol i:after{content:'';position:absolute;left:5px;right:5px;top:15px;height:1px;background:currentColor;opacity:.5}
.mode-symbol--three i:first-child{transform:translateX(-6px) rotate(-12deg)}.mode-symbol--three i:last-child{transform:translateX(6px) rotate(12deg)}
.reading-mode input:checked~.mode-symbol{color:#356b82}.reading-mode input:checked~.mode-symbol i{background:#f7fafb}
.reading-mode input:checked~.mode-symbol--three i:first-child{transform:translateX(-8px) rotate(-20deg)}.reading-mode input:checked~.mode-symbol--three i:last-child{transform:translateX(8px) rotate(20deg)}
.reverse-setting{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;min-height:54px;padding:12px 3px 0}
.reverse-setting>span:first-child{display:flex;align-items:center;gap:12px;font-size:12px}.reverse-setting small{font-size:10px;color:#587583}
.reverse-switch{width:35px;height:21px;position:relative;border:1px solid #8ca9b8;border-radius:20px;background:#d7e4eb;flex:0 0 35px;transition:background 180ms ease,border-color 180ms ease}
.reverse-switch i{position:absolute;top:3px;left:3px;width:13px;height:13px;background:#f7fafb;border-radius:50%;box-shadow:0 1px 2px #24475720;transition:transform var(--setting-time) var(--setting-ease)}
.reverse-setting input:checked+.reverse-switch{background:#356b82;border-color:#356b82}.reverse-setting input:checked+.reverse-switch i{transform:translateX(14px)}
.reverse-setting input:focus-visible+.reverse-switch{outline:2px solid #356b82;outline-offset:4px}
@media(hover:hover) and (pointer:fine){.reading-mode:hover .mode-paper{opacity:.65}.reading-mode input:checked~.mode-paper{opacity:1}}
@media(max-width:400px){.reading-mode{gap:14px;padding:13px 10px}.mode-copy b{font-size:18px}.mode-copy small{font-size:9px}.reverse-setting small{font-size:9px}}
@media(prefers-reduced-motion:reduce){*,*:after{transition:none!important}}
</style>
