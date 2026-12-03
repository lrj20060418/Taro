<script setup>
import {ref,computed,defineAsyncComponent,onMounted,onUnmounted,watch,nextTick} from 'vue';
import {writerDeck,getCard,cardSvg,svgUrl,suits} from './writers.mjs';
import {drawCards} from './draw.mjs';
import {useTilt} from './useTilt';
const {enabled:tiltEnabled,requesting:tiltRequesting,status:tiltStatus,tilt,toggle:toggleTilt}=useTilt();
const Scene=defineAsyncComponent({loader:()=>import('./components/WriterScene.vue'),onError(error,retry,fail){fail();}});
const count=ref(1),reverse=ref(true),cards=ref([]),pending=ref([]),detail=ref(null),poster=ref(''),busy=ref(false),message=ref(''),explore=ref(false),library=ref(false),dialogEl=ref(null),filter=ref('全部'),search=ref('');
const positions=computed(()=>cards.value.length===1?['此刻的提示']:['过去','现在','未来']);
const today=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric'}).format(new Date());
const filtered=computed(()=>writerDeck.filter(c=>(filter.value==='全部'||filter.value===c.suit)&&(!search.value||[c.title,c.author,c.keywords,c.quote].join(' ').includes(search.value))));
const modalOpen=computed(()=>detail.value!==null||!!poster.value||library.value||explore.value);
const cache=new Map();function art(i){if(!cache.has(i))cache.set(i,svgUrl(cardSvg(i)));return cache.get(i);}
function draw(){if(pending.value.length)return;poster.value='';message.value='';pending.value=drawCards(count.value,reverse.value);explore.value=true;}
function complete(){if(!pending.value.length)return;cards.value=pending.value;pending.value=[];explore.value=false;nextTick(()=>document.querySelector('.result-head h1')?.focus());}
function closeModal(){if(pending.value.length){complete();return;}detail.value=null;poster.value='';library.value=false;explore.value=false;}
function reset(){cards.value=[];pending.value=[];poster.value='';detail.value=null;explore.value=false;}
let previousFocus;
watch(modalOpen,async open=>{document.body.style.overflow=open?'hidden':'';if(open){previousFocus=document.activeElement;await nextTick();dialogEl.value?.focus();}else previousFocus?.focus();});
function keydown(e){
 if(!modalOpen.value)return;
 if(e.key==='Escape')closeModal();
 if(e.key==='Tab'){
 const items=dialogEl.value?.querySelectorAll('button:not(:disabled),a[href],input,select,[tabindex="0"]');if(!items?.length)return;
 const first=items[0],last=items[items.length-1];
 if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialogEl.value)){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 }
}
onMounted(()=>document.addEventListener('keydown',keydown));
onUnmounted(()=>{document.removeEventListener('keydown',keydown);document.body.style.overflow='';});
async function save(){
 if(busy.value)return;busy.value=true;message.value='';
 try{
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1440;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#e7eff3';ctx.fillRect(0,0,1080,1440);ctx.textAlign='center';ctx.fillStyle='#244757';ctx.font='48px serif';ctx.fillText('作家塔罗',540,110);
 ctx.font='24px sans-serif';ctx.fillStyle='#587583';ctx.fillText(today+' / 让文字照见此刻',540,165);
 const n=cards.value.length,w=n===1?430:285,h=w*1.6,gap=25,start=(1080-n*w-(n-1)*gap)/2,y=n===1?240:350;
 for(let j=0;j<n;j++){
 const c=cards.value[j],meta=getCard(c.index),x=start+j*(w+gap),image=new Image();image.src=art(c.index);await image.decode();
 ctx.save();if(c.reversed){ctx.translate(x+w,y+h);ctx.rotate(Math.PI);ctx.drawImage(image,0,0,w,h);}else ctx.drawImage(image,x,y,w,h);ctx.restore();
 ctx.fillStyle='#244757';ctx.font='28px serif';ctx.fillText(positions.value[j]+' / '+meta.title,x+w/2,y+h+55);ctx.font='23px serif';ctx.fillText(meta.author,x+w/2,y+h+94);
 ctx.fillStyle='#587583';ctx.font='20px sans-serif';ctx.fillText(c.reversed?'逆位 / 向内阅读':'正位 / 向外探索',x+w/2,y+h+132);
 }
 ctx.fillStyle='#244757';ctx.font='28px serif';ctx.fillText('有些句子，恰好在今天读懂。',540,1250);ctx.fillStyle='#587583';ctx.font='20px sans-serif';ctx.fillText('文学配对与引句依牌册设定 · 仅供娱乐与自我探索',540,1330);
 poster.value=canvas.toDataURL('image/png');
 }catch(e){message.value='图片生成失败，请重试或截屏保存。';}finally{busy.value=false;}
}
</script>
<template>
<main class="observatory">
 <header class="top"><a class="brand" href="#" @click.prevent="reset"><span class="brand-mark" aria-hidden="true">✳</span><span>作家塔罗</span></a><nav class="header-actions" aria-label="页面导航"><button v-if="cards.length" class="text-button" @click="reset">返回首页</button><button class="text-button" @click="library=true">牌册</button></nav></header>
 <section v-if="!cards.length" class="landing">
  <div class="introduction"><p class="date">{{today}}</p><h1>有些句子，<br>恰好在今天读懂。</h1></div>
  <div class="card-table writer-table" :style="{'--tilt-x':tilt.x,'--tilt-y':tilt.y}" aria-hidden="true"><div class="table-ellipse"></div><img class="hero-card hero-left" :src="art(18)" alt=""><img class="hero-card hero-right" :src="art(19)" alt=""><img class="hero-card hero-center" :src="art(17)" alt=""></div>
  <section class="console" aria-label="设置抽牌"><div class="options" :class="{'three-selected':count===3}" role="group" aria-label="牌阵"><button :aria-pressed="count===1" @click="count=1"><b>单张</b></button><button :aria-pressed="count===3" @click="count=3"><b>三张</b></button></div><label class="reverse"><input type="checkbox" v-model="reverse"><span class="check-label">包含逆位</span></label><button class="primary" :disabled="pending.length>0" @click="draw"><span class="draw-title">翻开<span>这一页</span></span><span class="draw-seal" aria-hidden="true">✳</span><span class="draw-corner" aria-hidden="true">↗</span></button><button class="tilt-toggle" :aria-pressed="tiltEnabled" :disabled="tiltRequesting" @click="toggleTilt"><span aria-hidden="true">◈</span> {{tiltEnabled?'倾斜感应已开':'开启倾斜互动'}}</button><p v-if="tiltStatus" class="tilt-status" role="status">{{tiltStatus}}</p></section>
 </section>
 <section v-else class="results" aria-live="polite">
  <div class="result-head"><h1 tabindex="-1">今日之牌</h1></div>
  <div class="spread" :class="{single:cards.length===1}"><button v-for="(c,j) in cards" :key="c.index" class="drawn" @click="detail=c.index"><span class="position">{{positions[j]}}</span><img :src="art(c.index)" :class="{reversed:c.reversed}" :alt="getCard(c.index).author+' / '+getCard(c.index).title" width="200" height="320"><div class="card-copy"><h2>{{getCard(c.index).title}} <small>{{c.reversed?'逆位':'正位'}}</small></h2><p>{{getCard(c.index).keywords}}</p><small v-if="getCard(c.index).note" class="quote-note">{{getCard(c.index).note}}</small></div></button></div>
  <div class="result-actions"><button class="primary save-button" :class="{'is-busy':busy}" :aria-busy="busy" :disabled="busy" @click="save">{{busy?'正在生成…':'保存'}}</button><button class="text-button" @click="draw">重抽</button></div><p role="status">{{message}}</p>
 </section>
 <footer class="site-foot"><small>仅供娱乐与自我探索</small></footer>
 <Transition name="dialog-motion"><div v-if="modalOpen" class="modal-backdrop" @click.self="closeModal">
  <section ref="dialogEl" tabindex="-1" class="modal" :class="{'scene-modal':explore}" role="dialog" aria-modal="true" :aria-label="explore?'文字星图':poster?'分享图片':detail!==null?'作家牌解读':'作家牌册'">
   <button class="close" :aria-label="pending.length?'跳过动画':'关闭'" @click="closeModal">{{pending.length?'跳过':'×'}}</button>
   <div :key="explore?'scene':poster?'poster':detail!==null?'detail-'+detail:'library'" class="modal-content" :class="{'content-reveal':!explore}"><template v-if="explore"><Scene :selection="pending" :tilt="tilt" @complete="complete"/></template>
   <template v-else-if="poster"><img class="poster-image" :src="poster" alt="作家塔罗分享图"><a class="primary download" :href="poster" download="作家塔罗-文字的回信.png">下载图片</a></template>
   <template v-else-if="detail!==null"><button v-if="library" class="text-button" @click="detail=null">← 返回牌册</button><div class="story-head"><img :src="art(detail)" :alt="getCard(detail).title" width="140" height="224"><div><p class="date">{{getCard(detail).suit}} / {{getCard(detail).num}}</p><h2>{{getCard(detail).author}}</h2><p>{{getCard(detail).title}} / {{getCard(detail).keywords}}</p></div></div><div class="writer-reading"><blockquote>“{{getCard(detail).quote}}”</blockquote><p v-if="getCard(detail).note" class="quote-note">引句标注：{{getCard(detail).note}}</p></div></template>
   <template v-else><h2>作家牌册</h2><input v-model="search" class="library-search" aria-label="搜索作家或牌面" placeholder="搜索作家、牌名或句子"><div class="suit-tabs" role="group" aria-label="牌组筛选"><button v-for="s in ['全部',...suits]" :key="s" :aria-pressed="filter===s" @click="filter=s">{{s}}</button></div><div class="library-grid" :key="filter"><button v-for="c in filtered" :key="c.index" @click="detail=c.index"><span>{{c.title}}</span><b>{{c.author}}</b></button></div><p v-if="!filtered.length" class="empty-search">没有找到，试试其他作家或关键词。</p></template>
  </div></section>
 </div>
</Transition></main>
</template>






