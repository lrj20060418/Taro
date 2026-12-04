<script setup>
import {computed} from 'vue';
import {cardArtUrl,cardBackUrl} from '../card-art.mjs';
import {cardTitle} from '../presentation.mjs';
const props=defineProps({index:Number,reversed:Boolean,flipped:{type:Boolean,default:true},tilt:{type:Object,default:()=>({x:0,y:0})}});
const surface=computed(()=>({transform:props.flipped?`rotateX(${-props.tilt.y*9}deg) rotateY(${props.tilt.x*11}deg)`:'none','--glint-x':`${50+props.tilt.x*35}%`,'--glint-y':`${50+props.tilt.y*35}%`}));
</script>
<template><span class="tilt-card" :class="{'is-flipped':flipped}" :style="surface"><span class="flip-card-inner"><span class="card-side card-back"><img :src="cardBackUrl" alt="牌背" width="600" height="960" draggable="false"></span><span class="card-side card-front"><img :src="cardArtUrl(index)" :class="{reversed}" :alt="flipped?cardTitle(index):''" width="600" height="960" draggable="false"><span class="card-glint" aria-hidden="true"></span></span></span></span></template>
<style scoped>
.tilt-card{display:block;position:relative;width:100%;aspect-ratio:5/8;transform-style:preserve-3d;transition:transform 140ms ease-out;filter:drop-shadow(0 10px 14px #2f4a6b24)}
.flip-card-inner{position:absolute;inset:0;display:block;transform-style:preserve-3d;transition:transform 750ms cubic-bezier(.2,.65,.2,1)}
.is-flipped .flip-card-inner{transform:rotateY(180deg)}
.card-side{display:block;position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:2px;overflow:hidden;background:#eef3fb}
.card-front{transform:rotateY(180deg)}.card-side img{display:block;width:100%;height:100%;object-fit:contain}.card-side img.reversed{transform:rotate(180deg)}
.card-glint{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at var(--glint-x) var(--glint-y),#dbe8fb1c,transparent 68%);mix-blend-mode:screen}
@media(prefers-reduced-motion:reduce){.tilt-card,.flip-card-inner{transition:none}.tilt-card{transform:none!important}.card-glint{display:none}}
</style>
