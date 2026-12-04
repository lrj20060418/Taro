<script setup>
import {ref,computed,onMounted,onUnmounted,watch,nextTick} from 'vue';
import {writerDeck,getCard,suits} from './writers.mjs';
import {cardArtUrl as art,cardTokenUrl} from './card-art.mjs';
import {cardMeaning} from './meanings.mjs';
import {cardTitle,minorNumeral,readingCaption,posterFooter} from './presentation.mjs';
import {useTilt} from './useTilt';
import DrawSettings from './components/DrawSettings.vue';
import DrawExperience from './components/DrawExperience.vue';
import TiltCard from './components/TiltCard.vue';
const {enabled:tiltEnabled,requesting:tiltRequesting,status:tiltStatus,tilt,motion,toggle:toggleTilt}=useTilt();
const count=ref(1),reverse=ref(true),cards=ref([]),detail=ref(null),poster=ref(''),busy=ref(false),message=ref(''),explore=ref(false),library=ref(false),dialogEl=ref(null),filter=ref('全部'),search=ref('');
const positions=computed(()=>cards.value.length===1?['此刻的提示']:['过去','现在','未来']);
const today=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric'}).format(new Date());
const filtered=computed(()=>writerDeck.filter(c=>(filter.value==='全部'||filter.value===c.suit)&&(!search.value||[cardTitle(c.index),c.title,c.author,c.keywords,c.quote].join(' ').includes(search.value))));
const libraryPage=ref(0),libraryColumns=ref(3),libraryRows=ref(3);
const libraryPageSize=computed(()=>libraryColumns.value*libraryRows.value);
const libraryPages=computed(()=>Math.max(1,Math.ceil(filtered.value.length/libraryPageSize.value)));
const libraryCards=computed(()=>filtered.value.slice(libraryPage.value*libraryPageSize.value,(libraryPage.value+1)*libraryPageSize.value));
function sizeLibrary(){libraryColumns.value=innerWidth<360?2:innerWidth<=600?3:4;libraryRows.value=innerHeight<700?2:3;libraryPage.value=Math.min(libraryPage.value,libraryPages.value-1);}
watch([filter,search],()=>{libraryPage.value=0;});
function pageLibrary(step){libraryPage.value=Math.max(0,Math.min(libraryPages.value-1,libraryPage.value+step));}
const modalOpen=computed(()=>detail.value!==null||!!poster.value||library.value||explore.value);
function draw(){if(explore.value)return;poster.value='';message.value='';explore.value=true;}
function complete(selection){cards.value=selection;explore.value=false;nextTick(()=>document.querySelector('.result-head h1')?.focus());}
function closeModal(){detail.value=null;poster.value='';library.value=false;explore.value=false;}
function reset(){cards.value=[];poster.value='';detail.value=null;explore.value=false;}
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
onMounted(()=>{document.addEventListener('keydown',keydown);window.addEventListener('resize',sizeLibrary);sizeLibrary();});
onUnmounted(()=>{document.removeEventListener('keydown',keydown);window.removeEventListener('resize',sizeLibrary);document.body.style.overflow='';});
async function save(){
 if(busy.value)return;busy.value=true;message.value='';
 try{
 await document.fonts.ready;
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1440;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#e7eff3';ctx.fillRect(0,0,1080,1440);ctx.textAlign='center';ctx.fillStyle='#244757';ctx.font='70px "Brunella Script"';ctx.fillText('Cyanometer Tools',540,100);
 ctx.font='27px "Qingke Yuwei"';ctx.fillStyle='#587583';ctx.fillText('天蓝计文学塔罗小工具',540,165);
 const n=cards.value.length,w=n===1?430:285,h=w*1.6,gap=25,start=(1080-n*w-(n-1)*gap)/2,y=n===1?240:350;
 for(let j=0;j<n;j++){
 const c=cards.value[j],x=start+j*(w+gap),image=new Image();image.src=art(c.index);await image.decode();
 ctx.save();if(c.reversed){ctx.translate(x+w,y+h);ctx.rotate(Math.PI);ctx.drawImage(image,0,0,w,h);}else ctx.drawImage(image,x,y,w,h);ctx.restore();
 const caption=readingCaption(c,positions.value[j]);
 const sizes=[23,30,23,21];
 caption.forEach((line,k)=>{ctx.fillStyle=k===3?'#587583':'#244757';ctx.font=`${sizes[k]}px "Qingke Yuwei"`;const measured=ctx.measureText(line).width;if(measured>w-12)ctx.font=`${sizes[k]*(w-12)/measured}px "Qingke Yuwei"`;ctx.fillText(line,x+w/2,y+h+48+k*43);});
 }
 ctx.fillStyle='#244757';ctx.font='28px "Qingke Yuwei"';ctx.fillText(posterFooter[0],540,1250);ctx.fillStyle='#587583';ctx.font='20px "Qingke Yuwei"';ctx.fillText(posterFooter[1],540,1330);
 poster.value=canvas.toDataURL('image/png');
 }catch(e){message.value='图片生成失败，请重试或截屏保存。';}finally{busy.value=false;}
}
</script>
<template>
<main class="observatory">
 <header class="top"><a class="brand" href="#" @click.prevent="reset" aria-label="天蓝计文学塔罗小工具首页"><span class="brand-title" lang="en">Cyanometer Tools</span><span class="brand-subtitle">天蓝计文学塔罗小工具</span></a><nav class="header-actions" aria-label="页面导航"><button v-if="cards.length" class="text-button" @click="reset">返回首页</button><button class="text-button" @click="library=true">牌册</button></nav></header>
 <section v-if="!cards.length" class="landing">
  <div class="introduction"><p class="date">{{today}}</p><h1 class="intro-lead">塔罗是人类智慧的结晶，作家的作品亦是。</h1><p class="lede">我们为每位作家匹配了一张他/她的精神最能代表的塔罗，并制作了抽牌工具，望这些语句能指引你，帮你解开心中之郁结。</p></div>
  <div class="card-table writer-table" :class="{'preview-three':count===3}" :style="{'--tilt-x':tilt.x,'--tilt-y':tilt.y}" aria-hidden="true"><div class="table-ellipse"></div><img class="hero-card hero-left" :src="art(18)" alt=""><img class="hero-card hero-right" :src="art(19)" alt=""><img class="hero-card hero-center" :src="art(17)" alt=""></div>
  <section class="console" aria-label="设置抽牌"><DrawSettings v-model:count="count" v-model:reverse="reverse" /><button class="primary" :disabled="explore" @click="draw"><span class="draw-title">{{count===1?'邂逅':'跟随'}}<span>{{count===1?'今日箴言':'时间之流'}}</span></span><span class="draw-seal" aria-hidden="true">✳</span><span class="draw-corner" aria-hidden="true">↗</span></button><button class="tilt-toggle" :aria-pressed="tiltEnabled" :disabled="tiltRequesting" @click="toggleTilt"><span aria-hidden="true">◈</span> {{tiltEnabled?'倾斜感应已开':'开启倾斜互动'}}</button><p v-if="tiltStatus" class="tilt-status" role="status">{{tiltStatus}}</p></section>
 </section>
 <section v-else class="results" aria-live="polite">
  <div class="result-head"><h1 tabindex="-1">今日之牌</h1></div>
  <div class="spread" :class="{single:cards.length===1}"><button v-for="(c,j) in cards" :key="c.index" class="drawn" @click="detail=c.index"><span class="position">{{positions[j]}}</span><TiltCard :index="c.index" :reversed="c.reversed" :tilt="tilt"/><div class="card-copy"><h2>{{cardTitle(c.index)}} <small>{{c.reversed?'逆位':'正位'}}</small></h2><p>{{cardMeaning(c.index)[c.reversed?'reversed':'upright']}}</p><small v-if="getCard(c.index).note" class="quote-note">{{getCard(c.index).note}}</small></div></button></div>
  <div class="result-actions"><button class="primary save-button" :class="{'is-busy':busy}" :aria-busy="busy" :disabled="busy" @click="save">{{busy?'正在生成…':'保存'}}</button><button class="text-button" @click="draw">重抽</button></div><p role="status">{{message}}</p>
 </section>
 <footer class="site-foot"><small>仅供娱乐与自我探索</small></footer>
 <Transition name="dialog-motion"><div v-if="modalOpen" class="modal-backdrop" @click.self="closeModal">
  <section ref="dialogEl" tabindex="-1" class="modal" :class="{'scene-modal':explore,'detail-modal':detail!==null,'library-modal':library&&detail===null}" role="dialog" aria-modal="true" :aria-label="explore?'互动抽牌':poster?'分享图片':detail!==null?'作家牌解读':'作家牌册'">
   <button class="close" aria-label="关闭" @click="closeModal">×</button>
   <div :key="explore?'scene':poster?'poster':detail!==null?'detail-'+detail:'library'" class="modal-content" :class="{'content-reveal':!explore}"><template v-if="explore"><DrawExperience :count="count" :reverse="reverse" :motion="motion" :tilt="tilt" :tilt-enabled="tiltEnabled" :tilt-status="tiltStatus" @toggle-tilt="toggleTilt" @complete="complete"/></template>
   <template v-else-if="poster"><img class="poster-image" :src="poster" alt="作家塔罗分享图"><a class="primary download" :href="poster" download="作家塔罗-文字的回信.png">下载图片</a></template>
   <template v-else-if="detail!==null"><button v-if="library" class="text-button detail-back" @click="detail=null">← 返回牌册</button><img class="detail-card" :src="art(detail)" :alt="cardTitle(detail)+' / '+getCard(detail).author" width="600" height="960"><div class="card-meanings"><p><span>正位</span><i aria-hidden="true">/</i>{{cardMeaning(detail).upright}}</p><p><span>逆位</span><i aria-hidden="true">/</i>{{cardMeaning(detail).reversed}}</p></div></template>
   <template v-else><h2>作家牌册</h2><input v-model="search" class="library-search" aria-label="搜索作家或牌面" placeholder="搜索作家、牌名或句子"><div class="library-filter" role="group" aria-label="牌组筛选"><span class="filter-label">筛选</span><template v-for="(s,i) in ['全部',...suits]" :key="s"><span v-if="i" class="filter-divider" aria-hidden="true">/</span><button :aria-pressed="filter===s" @click="filter=s">{{s}}</button></template></div><div class="token-library" :key="filter+'-'+libraryPage" :style="{'--library-columns':libraryColumns,'--library-rows':libraryRows}"><button v-for="c in libraryCards" :key="c.index" @click="detail=c.index" :aria-label="cardTitle(c.index)+' / '+c.author"><span class="library-token"><img :src="cardTokenUrl(c.index)" alt="" width="90" height="90" loading="lazy"><b v-if="minorNumeral(c.index)" class="minor-numeral" aria-hidden="true">{{minorNumeral(c.index)}}</b></span><span class="library-label">{{cardTitle(c.index)}}<i aria-hidden="true"> / </i>{{c.author}}</span></button></div><p v-if="!filtered.length" class="empty-search">没有找到，试试其他作家或关键词。</p><nav class="library-pages" aria-label="牌册分页"><button aria-label="上一页牌册" :disabled="libraryPage===0" @click="pageLibrary(-1)">←</button><span>{{libraryPage+1}} / {{libraryPages}} <small>· {{filtered.length}} 张</small></span><button aria-label="下一页牌册" :disabled="libraryPage===libraryPages-1" @click="pageLibrary(1)">→</button></nav></template>
  </div></section>
 </div>
</Transition></main>
</template>
