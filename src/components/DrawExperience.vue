<script setup>
import {computed,nextTick,onMounted,onUnmounted,ref} from 'vue';
import {cardArtUrl,cardBackUrl} from '../card-art.mjs';
import {shuffledDeck} from '../draw.mjs';
import {shuffleSpeed} from '../motion.mjs';
import {readingCaption} from '../presentation.mjs';
import TiltCard from './TiltCard.vue';
const props=defineProps({count:{type:Number,default:1},reverse:{type:Boolean,default:true},motion:{type:Number,default:0},tilt:{type:Object,default:()=>({x:0,y:0})},tiltEnabled:Boolean,tiltStatus:String});
const emit=defineEmits(['complete','toggle-tilt']);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const stage=ref(reduced.matches?'pick':'shuffle'),deck=shuffledDeck(props.reverse),chosen=ref([]),page=ref(0),host=ref(null),stack=ref(null),fan=ref(null),ready=ref(false),flipped=ref([]);
const pageSize=13,pageCount=Math.ceil(deck.length/pageSize);
const visible=computed(()=>deck.slice(page.value*pageSize,(page.value+1)*pageSize));
const labels=computed(()=>props.count===1?['今日箴言']:['过去','现在','未来']);
const remaining=computed(()=>props.count-chosen.value.length);
const captions=computed(()=>chosen.value.map((c,i)=>readingCaption(c,labels.value[i])));
let frame,last=0,elapsed=0,alive=true,revealTimer,radiusX=120,radiusY=160;
const ease=t=>t*t*(3-2*t);
async function spread(){cancelAnimationFrame(frame);stage.value='pick';await nextTick();if(alive)fan.value?.querySelector('button:not(:disabled)')?.focus({preventScroll:true});}
function tick(now){
 const dt=last?Math.min(now-last,50):0;last=now;if(!document.hidden)elapsed+=dt*shuffleSpeed(props.motion);
 const amount=elapsed<650?ease(elapsed/650):elapsed<3000?1:1-ease(Math.min(1,(elapsed-3000)/1000));
 const nodes=stack.value?.children||[];
 for(let i=0;i<nodes.length;i++){
  const angle=i*2.39996+elapsed*.00042*(i%2?1:-1),radius=.25+.75*((i*7)%20)/19;
  const x=Math.cos(angle)*radiusX*radius*amount,y=Math.sin(angle)*radiusY*radius*amount+(i-9.5)*.65*(1-amount);
  const rotation=(Math.sin(angle*1.4)*38+(i%3-1)*12)*amount;
  nodes[i].style.transform=`translate3d(${x}px,${y}px,0) rotate(${rotation}deg)`;
  nodes[i].style.zIndex=String(amount>.1?Math.round(y+300):i);
 }
 if(elapsed>=4400){spread();return;}frame=requestAnimationFrame(tick);
}
function skipShuffle(){elapsed=Math.max(elapsed,3000);}
function selected(index){return chosen.value.some(c=>c.index===index);}
async function reveal(){stage.value='reveal';await nextTick();host.value?.querySelector('.reveal-card-button')?.focus({preventScroll:true});}
async function choose(card){
 if(stage.value!=='pick'||remaining.value===0||selected(card.index))return;
 chosen.value.push({...card});const image=new Image();image.src=cardArtUrl(card.index);
 if(remaining.value===0)revealTimer=setTimeout(reveal,reduced.matches?0:420);
}
async function turnPage(step){page.value=(page.value+step+pageCount)%pageCount;await nextTick();fan.value?.scrollTo({left:0});}
function cardStyle(i){const offset=i-(visible.value.length-1)/2;return {'--fan-i':i,'--fan-angle':`${offset*3.4}deg`,'--fan-y':`${-Math.pow(offset,2)*1.45}px`};}
function flip(i){if(!flipped.value[i])flipped.value[i]=true;}
function finish(){if(flipped.value.filter(Boolean).length===props.count)emit('complete',chosen.value.map(c=>({...c})));}
function preference(){if(reduced.matches&&stage.value==='shuffle')spread();}
onMounted(async()=>{
 const image=new Image();image.src=cardBackUrl;try{await image.decode();}catch{}
 if(!alive)return;ready.value=true;reduced.addEventListener('change',preference);
 const surface=stack.value?.parentElement;
 if(surface){const bounds=surface.getBoundingClientRect(),width=stack.value.clientWidth;radiusX=Math.max(65,Math.min(320,(bounds.width-width*1.55)/2));radiusY=Math.max(100,Math.min(210,(bounds.height-width*1.9)/2));}
 if(stage.value==='shuffle'){last=performance.now();frame=requestAnimationFrame(tick);}else spread();
});
onUnmounted(()=>{alive=false;cancelAnimationFrame(frame);clearTimeout(revealTimer);reduced.removeEventListener('change',preference);});
</script>
<template>
 <div ref="host" class="draw-experience" :class="'stage-'+stage" :data-speed="shuffleSpeed(motion).toFixed(2)">
  <template v-if="stage==='shuffle'">
   <div class="shuffle-surface" role="img" aria-label="塔罗牌散开洗牌后合拢"><div ref="stack" class="rigid-stack" :class="{'is-ready':ready}"><img v-for="n in 20" :key="n" :src="cardBackUrl" alt="" draggable="false" width="100" height="160"></div></div>
   <button class="skip-shuffle" @click="skipShuffle">开始选牌 ↗</button>
  </template>
  <template v-else-if="stage==='pick'">
   <header class="selection-heading"><p>{{count===1?'邂逅今日箴言':'跟随时间之流'}}</p></header>
   <div class="chosen-slots" :class="{single:count===1}"><figure v-for="(label,i) in labels" :key="label" class="chosen-slot"><div class="slot-outline" :class="{'is-filled':!!chosen[i]}"><img v-if="chosen[i]" :src="cardBackUrl" alt="已选牌背" width="600" height="960"><span v-else aria-hidden="true">{{['I','II','III'][i]}}</span></div><figcaption>{{label}}</figcaption></figure></div>
   <p class="selection-progress" role="status">{{remaining?'凭直觉，选取'+remaining+'张牌':'你的牌已就位'}}</p>
   <div ref="fan" class="fan-window" aria-label="待选牌组，可横向滑动"><div class="card-fan" :key="page"><button v-for="(card,i) in visible" :key="card.index" class="fan-card" :style="cardStyle(i)" :disabled="selected(card.index)||remaining===0" :class="{'is-chosen':selected(card.index)}" :aria-label="'选择第'+(page*pageSize+i+1)+'张牌'" @click="choose(card)"><img :src="cardBackUrl" alt="" width="600" height="960" draggable="false"></button></div></div>
   <div class="deck-pages" aria-label="切换牌组"><button @click="turnPage(-1)" :disabled="!remaining" aria-label="上一组牌">←</button><span>{{page+1}} / {{pageCount}}</span><button @click="turnPage(1)" :disabled="!remaining" aria-label="下一组牌">→</button></div>
  </template>
  <section v-else class="reveal-board" aria-label="逐张翻牌">
   <header class="selection-heading"><p>{{count===1?'邂逅今日箴言':'跟随时间之流'}}</p></header>
   <div class="reveal-spread" :class="{single:count===1}"><figure v-for="(card,i) in chosen" :key="card.index" class="reveal-item"><figcaption>{{labels[i]}}</figcaption><button class="reveal-card-button" :aria-label="flipped[i]?'已翻开'+captions[i][1]:'翻开'+labels[i]+'的牌'" :aria-pressed="!!flipped[i]" @click="flip(i)"><TiltCard :index="card.index" :reversed="card.reversed" :flipped="!!flipped[i]" :tilt="tilt"/></button><div class="reveal-caption" aria-live="polite"><template v-if="flipped[i]"><p>{{captions[i][1]}}</p><small>{{captions[i][2]}}</small><small>{{captions[i][3]}}</small></template></div></figure></div>
   <p v-if="flipped.filter(Boolean).length<count" class="reveal-instruction">轻触任意牌面，逐张翻开</p>
   <div class="reveal-actions"><button v-if="flipped.filter(Boolean).length===count" class="confirm-reading" @click="finish">{{count===1?'读懂这一句':'查看完整牌阵'}} <span aria-hidden="true">↗</span></button><span v-else class="action-space" aria-hidden="true"></span></div>
   <button class="reveal-tilt" :aria-pressed="tiltEnabled" @click="emit('toggle-tilt')">{{tiltEnabled?'倾斜感应已开':'开启倾斜互动'}}</button><p v-if="tiltStatus" class="reveal-status" role="status">{{tiltStatus}}</p>
  </section>
 </div>
</template>
<style scoped>
.draw-experience{position:relative;min-height:100svh;width:100%;overflow:hidden;background:radial-gradient(ellipse at 50% 38%,#f3f8fa,#e1ebf0 75%);color:#244757;padding:64px 28px 40px;font-family:var(--font-text)}
.shuffle-surface{height:calc(100svh - 160px);min-height:300px;display:flex;align-items:center;justify-content:center}.rigid-stack{position:relative;width:112px;height:179px;opacity:0}.rigid-stack.is-ready{opacity:1}.rigid-stack img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:3px;box-shadow:1px 1px 0 #b6c5ce,3px 6px 12px #19394b35;will-change:transform;backface-visibility:hidden}
.skip-shuffle{position:absolute;right:35px;bottom:32px;padding:12px 6px;border-bottom:1px solid #839fac;font-size:15px}
.selection-heading{text-align:center;font-size:26px;letter-spacing:.08em;margin-bottom:24px}.chosen-slots{display:flex;justify-content:center;gap:25px}.chosen-slot{margin:0;width:112px;text-align:center}.slot-outline{width:100%;aspect-ratio:5/8;border:1px dashed #94afbc;display:grid;place-items:center;border-radius:3px;color:#94afbc;background:#e2edf266}.slot-outline>span{font-size:25px}.slot-outline.is-filled{border:0;background:transparent;box-shadow:0 5px 15px #16364d1c}.slot-outline img{width:100%;height:100%;display:block;animation:card-placed 420ms cubic-bezier(.2,.7,.2,1) both}.chosen-slot figcaption{margin-top:10px;font-size:14px;letter-spacing:.15em}
.selection-progress{margin:24px 0 0;text-align:center;font-size:16px;min-height:30px}.fan-window{width:min(100%,880px);margin:0 auto;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;scrollbar-color:#93afbd transparent;overscroll-behavior-x:contain;padding:10px 0 0;touch-action:pan-x pan-y}.card-fan{position:relative;width:800px;height:290px;margin:auto;animation:fan-arrive 500ms ease-out both}
.fan-card{position:absolute;left:calc(45px + var(--fan-i)*51px);top:90px;width:100px;height:160px;padding:0;border:0;background:#080e17;border-radius:3px;transform:translateY(var(--fan-y)) rotate(var(--fan-angle));transform-origin:50% 50%;box-shadow:1px 1px 0 #b8c7cd,2px 3px 8px #142f443b;transition:translate 180ms,opacity 220ms,box-shadow 180ms;cursor:pointer;touch-action:manipulation}.fan-card img{width:100%;height:100%;display:block;border-radius:inherit}.fan-card:focus-visible{z-index:30;translate:0 -30px;outline:2px solid #477f99;outline-offset:3px}.fan-card.is-chosen{opacity:0;pointer-events:none}.fan-card:disabled{cursor:default}
.deck-pages{display:flex;align-items:center;justify-content:center;gap:26px;margin:6px auto 0;font-size:14px}.deck-pages button{min-width:48px;min-height:44px;font-size:23px}.deck-pages span{color:#627e89}.confirm-reading{display:flex;align-items:center;justify-content:space-between;width:260px;margin:0 auto;background:#285b73;color:#fff;padding:13px 22px;border-radius:3px;font-size:17px}
.stage-reveal{padding:56px 20px 18px;height:100svh;min-height:560px}.reveal-board{height:100%;display:flex;flex-direction:column;align-items:center;gap:10px}.reveal-positions{display:flex;justify-content:center;gap:30px;flex-shrink:0}.reveal-positions button{font-size:17px;letter-spacing:.12em;color:#7894a1}.reveal-positions [aria-current=step]{color:#244757;text-decoration:underline;text-underline-offset:7px}.reveal-focus{flex:1;min-height:0;width:100%;display:flex;justify-content:center;perspective:1100px;animation:reveal-arrive 650ms cubic-bezier(.2,.65,.2,1) both}.reveal-card-button{display:block;padding:0;height:100%;width:auto;aspect-ratio:5/8;max-width:80vw;max-height:570px;perspective:1100px;border-radius:2px}.reveal-card-button:focus:not(:focus-visible){outline:none}.reveal-card-button>.tilt-card{height:100%;width:100%}.reveal-caption{min-height:52px;text-align:center;flex-shrink:0}.reveal-caption p{font-size:16px}.reveal-caption small{display:block;margin-top:3px;font-size:14px;color:#627e89}.reveal-actions{flex-shrink:0}.action-space{display:block;height:48px}.reveal-tilt{font-size:12px;min-height:32px;flex-shrink:0;color:#627e89;padding:3px 10px}.reveal-status{font-size:11px;color:#627e89;flex-shrink:0}
@keyframes card-placed{from{opacity:0;scale:.86;translate:0 26px}to{opacity:1;scale:1;translate:0 0}}@keyframes fan-arrive{from{opacity:0;translate:0 15px}to{opacity:1;translate:0 0}}@keyframes reveal-arrive{from{opacity:0;transform:translateY(-130px) scale(.4)}to{opacity:1;transform:translateY(0) scale(1)}}
@media(hover:hover){.fan-card:not(:disabled):hover{z-index:25;translate:0 -28px;box-shadow:2px 12px 20px #142f4440}}
@media(max-width:600px){.draw-experience{padding:70px 16px 30px}.rigid-stack{width:90px;height:144px}.selection-heading{font-size:23px;margin-bottom:22px}.chosen-slots{gap:16px}.chosen-slot{width:83px}.chosen-slots.single .chosen-slot{width:106px}.selection-progress{font-size:15px;margin:22px 0 0}.card-fan{width:704px;height:260px}.fan-card{left:calc(34px + var(--fan-i)*45px);width:90px;height:144px;top:85px}.fan-window{width:calc(100% + 32px);margin-left:-16px;padding-left:0}.skip-shuffle{right:24px}.deck-pages{margin-top:8px}.stage-reveal{padding:48px 16px max(12px,env(safe-area-inset-bottom));min-height:500px}.reveal-board{gap:8px}.reveal-card-button{max-width:78vw}.reveal-caption{min-height:50px}.reveal-positions button{font-size:15px}.reveal-caption p{font-size:15px}.reveal-caption small{font-size:13px}}
@media(prefers-reduced-motion:reduce){.fan-card,.slot-outline img,.card-fan,.reveal-focus{animation:none!important;transition:none!important}.fan-card:hover,.fan-card:focus-visible{translate:none}}
.reveal-board>.selection-heading{margin:0;flex-shrink:0}.reveal-spread{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:min(100%,960px);gap:26px;margin:auto 0;animation:reveal-arrive 650ms cubic-bezier(.2,.65,.2,1) both}.reveal-item{min-width:0;margin:0;text-align:center;perspective:1100px}.reveal-item figcaption{font-size:18px;letter-spacing:.14em;margin-bottom:20px}.reveal-card-button{width:100%;height:auto;max-width:calc((100svh - 310px)*.625);max-height:none;display:block;margin:0 auto;min-height:0}.reveal-caption{min-height:92px;padding-top:16px}.reveal-caption small{font-size:13px;line-height:1.6}.reveal-spread.single{grid-template-columns:1fr;width:min(78vw,320px)}.reveal-instruction{font-size:14px;color:#627e89;height:0;position:relative;top:18px}.reveal-actions{min-height:48px}
@media(max-width:600px){.reveal-spread{width:100%;gap:10px}.reveal-item figcaption{font-size:15px;margin-bottom:14px}.reveal-card-button{max-width:none}.reveal-spread.single{width:min(75vw,calc((100svh - 320px)*.625))}.reveal-caption{padding-top:14px;min-height:118px}.reveal-caption p{font-size:14px}.reveal-caption small{font-size:11px;overflow-wrap:anywhere}.reveal-board>.selection-heading{font-size:22px}.reveal-spread.single .reveal-caption{min-height:82px}.reveal-spread.single .reveal-caption small{font-size:13px}}
@media(prefers-reduced-motion:reduce){.reveal-spread{animation:none}}
</style>
