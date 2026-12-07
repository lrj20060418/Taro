<script setup>
defineProps({ count: Number });
const emit = defineEmits(['update:count']);
</script>

<template>
  <div class="draw-settings">
    <fieldset class="reading-modes" :class="{ 'is-three': count === 3 }">
      <legend class="visually-hidden">选择牌阵</legend>
      <label v-for="n in [1, 3]" :key="n" class="reading-mode" :aria-label="n === 1 ? '单张' : '三张'">
        <input type="radio" name="reading-mode" :value="n" :checked="count === n" @change="emit('update:count', n)" :aria-label="n === 1 ? '单张' : '三张'">
        <span class="mode-paper" aria-hidden="true" />
        <span class="mode-symbol" :class="{ 'mode-symbol--three': n === 3 }" aria-hidden="true"><i v-for="i in n" :key="i" /></span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
.draw-settings{--setting-ease:cubic-bezier(.22,1,.36,1);--setting-time:260ms;grid-column:1/-1;grid-row:1;width:100%;color:#2f4a6b}
.visually-hidden,.reading-mode input,.reverse-setting input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.reading-modes{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0;padding:0 0 12px;border:0;border-bottom:1px solid #acc3cf70;min-inline-size:0}
.reading-modes:after{content:'';position:absolute;left:0;bottom:-1px;width:calc(50% - 4px);height:2px;background:#2f5f9e;transform-origin:left;transition:transform var(--setting-time) var(--setting-ease)}
.reading-modes.is-three:after{transform:translateX(calc(100% + 8px))}
.reading-mode{position:relative;isolation:isolate;display:flex;gap:15px;align-items:center;padding:16px 14px;min-height:72px;cursor:pointer}
.mode-paper{position:absolute;inset:0;z-index:-1;border-radius:var(--r-sm) var(--r-lg) var(--r-sm) var(--r-sm);background:#f8fafec9;opacity:0;transform:translateY(3px);transition:opacity var(--setting-time) ease,transform var(--setting-time) var(--setting-ease)}
.reading-mode input:checked~.mode-paper{opacity:1;transform:translateY(0)}
.reading-mode input:focus-visible~.mode-paper{opacity:1;outline:2px solid #2f5f9e;outline-offset:3px}
.mode-copy{display:flex;flex-direction:column;gap:7px;min-width:0}.mode-copy b{font:20px/1.2 var(--font-text);letter-spacing:.12em;font-weight:400}
.mode-symbol{position:relative;display:block;width:42px;height:43px;flex:0 0 42px;color:#7897a7;transition:color var(--setting-time) ease}
.mode-symbol i{position:absolute;width:23px;height:35px;left:9px;top:4px;border:1px solid currentColor;border-radius:8px 8px 1px 1px;background:#eef3fb;transform-origin:50% 90%;transition:transform var(--setting-time) var(--setting-ease),background var(--setting-time) ease}
.mode-symbol i:after{content:'';position:absolute;left:5px;right:5px;top:15px;height:1px;background:currentColor;opacity:.5}
.mode-symbol--three i:first-child{transform:translateX(-6px) rotate(-12deg)}.mode-symbol--three i:last-child{transform:translateX(6px) rotate(12deg)}
.reading-mode input:checked~.mode-symbol{color:#2f5f9e}.reading-mode input:checked~.mode-symbol i{background:#f8fafe}
.reading-mode input:checked~.mode-symbol--three i:first-child{transform:translateX(-8px) rotate(-20deg)}.reading-mode input:checked~.mode-symbol--three i:last-child{transform:translateX(8px) rotate(20deg)}
.reverse-setting{position:relative;display:inline-flex;cursor:pointer;margin-top:12px;min-height:44px}
.reverse-option{display:flex;align-items:center;gap:12px;min-height:44px;padding:8px 14px;border:1px solid #acc3cf;border-radius:2px 12px 2px 2px;color:#4f6d92;background:transparent;transition:background var(--setting-time) ease,border-color var(--setting-time) ease,color var(--setting-time) ease}
.reverse-card{display:grid;place-items:center;width:17px;height:25px;border:1px solid currentColor;border-radius:5px 5px 1px 1px;font:17px/1 serif;transform:rotate(0);transition:transform 350ms var(--setting-ease)}
.reverse-card i{font-style:normal}.reverse-option>span:nth-child(2){font:14px var(--font-text);letter-spacing:.06em}
.reverse-check{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;opacity:.22}
.reverse-check path{stroke-dasharray:18;stroke-dashoffset:18;transition:stroke-dashoffset 200ms ease}
.reverse-setting input:checked+.reverse-option{background:#f8fafec9;border-color:#789eaf;color:#2f4a6b}
.reverse-setting input:checked+.reverse-option .reverse-card{transform:rotate(180deg)}
.reverse-setting input:checked+.reverse-option .reverse-check{opacity:1}.reverse-setting input:checked+.reverse-option path{stroke-dashoffset:0}
.reverse-setting input:focus-visible+.reverse-option{outline:2px solid #2f5f9e;outline-offset:4px}
@media(hover:hover) and (pointer:fine){.reading-mode:hover .mode-paper{opacity:.65}.reading-mode input:checked~.mode-paper{opacity:1}}
@media(max-width:400px){.reading-mode{gap:14px;padding:13px 10px}.mode-copy b{font-size:18px}}
@media(prefers-reduced-motion:reduce){*,*:after{transition:none!important}}
</style>
<style scoped>
@media(max-width:600px){
.reading-modes{padding-bottom:8px}
.reading-mode{padding:8px 10px;min-height:52px;gap:10px}
.mode-copy b{font-size:16px}
.mode-symbol{width:32px;height:33px;flex-basis:32px}
.mode-symbol i{width:18px;height:28px;left:7px;top:3px}
.reverse-setting{margin-top:6px;min-height:34px}
.reverse-option{min-height:34px;padding:4px 10px;gap:8px}
.reverse-option>span:nth-child(2){font-size:12px}
}
</style>
<style scoped>
@media(max-width:600px){
.mode-copy b{font-size:14px}
.reading-mode{padding:10px 10px;min-height:56px}
}
</style>
<style scoped>
.reading-mode input:checked~.mode-paper{background:#dbe6f8;box-shadow:inset 0 0 0 1px #5f7fa8}
.reading-mode input:checked~.mode-copy b{font-weight:600}
</style>
