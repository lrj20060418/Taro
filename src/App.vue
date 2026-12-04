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
import {readJson,writeJson,removeKey} from './storage.mjs';
const {enabled:tiltEnabled,requesting:tiltRequesting,status:tiltStatus,tilt,motion,toggle:toggleTilt}=useTilt();
const count=ref(1),cards=ref([]),flippedCards=ref([]),detail=ref(null),poster=ref(''),busy=ref(false),message=ref(''),explore=ref(false),library=ref(false),dialogEl=ref(null),filter=ref('全部'),search=ref('');
const MINI_TOOL=__MINITOOL__;
const savingPoster=ref(false),posterOpen=ref(false),drawDirty=ref(false),saveSeq=ref(0);
const lastResult=ref(null),draftState=ref(null),pendingDraft=ref(null),posterWarning=ref(''),publishing=ref(false);
const confirmDialog=ref(null),confirmEl=ref(null);let confirmPreviousFocus=null;
function cardsFromIndices(indices,orientations=[]){return (indices||[]).map((i,k)=>{const c=getCard(i);return c?{...c,reversed:!!(orientations&&orientations[k])}:null;}).filter(Boolean);}
function onDrawState(state){draftState.value=state;writeJson('taro-draft',state);}
function loadImage(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});}
function askConfirm(message){
 if(confirmDialog.value)return Promise.resolve(false);
 confirmPreviousFocus=document.activeElement;
 return new Promise(resolve=>{
  confirmDialog.value={message,resolve};
  nextTick(()=>confirmEl.value?.focus());
 });
}
function answerConfirm(value){
 const dialog=confirmDialog.value;if(!dialog)return;
 confirmDialog.value=null;dialog.resolve(value);
 nextTick(()=>{if(confirmPreviousFocus&&document.contains(confirmPreviousFocus))confirmPreviousFocus.focus?.();});
}
const positions=computed(()=>cards.value.length===1?['今日箴言']:['过去','现在','未来']);
const today=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric'}).format(new Date());
const filtered=computed(()=>{const q=search.value.trim().toLowerCase();return writerDeck.filter(c=>(filter.value==='全部'||filter.value===c.suit)&&(!q||[cardTitle(c.index),c.title,c.author,c.keywords,c.quote].join(' ').toLowerCase().includes(q)));});
const allFlipped=computed(()=>cards.value.length>0&&flippedCards.value.length===cards.value.length&&flippedCards.value.every(Boolean));
function meaningFor(card){const m=cardMeaning(card.index);return card.reversed?m.reversed:m.upright;}
function readingDetail(card,position){
 const m=meaningFor(card),rev=!!card.reversed;
 if(position==='过去')return rev
  ?`「${m}」在那时没能顺畅流动，可能被压抑，也可能被误读。它留下的不是判决，而是一段仍待辨认的记忆：什么该放下，什么值得重新拾起。`
  :`「${m}」曾是那段日子的底色。你凭它做出选择，也被它悄悄塑形；如今回望，不必替过去的自己辩解，那份经验已经成为你站立的地方。`;
 if(position==='现在')return rev
  ?`「${m}」正在提醒你：有些力气用错了方向，有些话还没有说开。先停下解释，承认卡住的地方；转机往往从一句实话开始。`
  :`「${m}」是此刻可用的力量，但别把它用成惯性。先看清自己真正想守住的东西，再决定下一步往哪里落；慢一点，反而更接近答案。`;
 return rev
  ?`「${m}」提示你：旧办法可能把路绕远，急迫也未必带来结果。换一种节奏、换一个说法，局面会松动。`
  :`「${m}」会沿着你现在的选择慢慢展开。它不是承诺，而是一条可以走的路；愿你走得清醒，也留一点余地给意外。`;
}
const readingBlocks=computed(()=>cards.value.length>1?cards.value.map((c,j)=>({
 label:positions.value[j],
 heading:`${positions.value[j]}：${cardTitle(c.index)}（${c.reversed?'逆位':'正位'}）`,
 detail:readingDetail(c,positions.value[j]),
})):[]);
const closingSummary=computed(()=>{
 if(cards.value.length<3)return '';
 const words=cards.value.map(meaningFor);
 return `「${words[0]}」是来处，「${words[1]}」是脚下，「${words[2]}」是远方。先照顾好当下，再走向下一步。`;
});
const modalOpen=computed(()=>detail.value!==null||posterOpen.value||library.value||explore.value);
async function draw(){
 if(explore.value||busy.value)return;
 let restore=null;
 if(draftState.value&&Array.isArray(draftState.value.chosen)&&draftState.value.chosen.length&&draftState.value.count===count.value){
  if(await askConfirm('发现上次未完成的抽牌，继续吗？'))restore=draftState.value;
  else{draftState.value=null;removeKey('taro-draft');}
 }
 pendingDraft.value=restore;
 poster.value='';posterOpen.value=false;message.value='';drawDirty.value=!!restore;explore.value=true;
 nextTick(()=>{pendingDraft.value=null;});
}
function openLast(){if(!lastResult.value)return;cards.value=lastResult.value.map(c=>({...c}));flippedCards.value=cards.value.map(()=>true);nextTick(()=>document.querySelector('.result-head h1')?.focus());}
function complete(selection){
 cards.value=selection;flippedCards.value=selection.map(()=>false);lastResult.value=selection.map(c=>({...c}));
 writeJson('taro-last',{cards:selection.map(c=>c.index),orientations:selection.map(c=>!!c.reversed),at:Date.now()});removeKey('taro-draft');draftState.value=null;pendingDraft.value=null;
 explore.value=false;drawDirty.value=false;nextTick(()=>document.querySelector('.result-head h1')?.focus());
}
const detailOriginIndex=ref(null),detailReversed=ref(false);
function openDetail(index,event,reversed=false){detailOriginIndex.value=index;detailReversed.value=!!reversed;detail.value=index;nextTick(()=>{if(library.value)dialogEl.value?.querySelector('.detail-back')?.focus();});}
function flipResult(index,reversed,j,event){if(!flippedCards.value[j]){flippedCards.value[j]=true;return;}openDetail(index,event,reversed);}

function backToLibrary(){detail.value=null;nextTick(()=>{const btn=dialogEl.value?.querySelector('.token-library button[data-index="'+detailOriginIndex.value+'"]');(btn||dialogEl.value?.querySelector('.token-library button'))?.focus();});}
async function closeModal(){
 message.value='';
 if(explore.value&&drawDirty.value&&!(await askConfirm('关闭抽牌？当前进度会保留，下次可以继续。')))return;
 if(posterOpen.value){posterOpen.value=false;saveSeq.value++;return;}
 detail.value=null;poster.value='';library.value=false;explore.value=false;
}
async function reset(){
 if(busy.value)return;
 if(cards.value.length&&!(await askConfirm('返回首页会收起本次结果，可在“上次解读”找回，确定吗？')))return;
 cards.value=[];flippedCards.value=[];poster.value='';posterOpen.value=false;detail.value=null;explore.value=false;drawDirty.value=false;message.value='';
}
let previousFocus,historyPushed=false,closingByHistory=false;
function onPop(){if(!modalOpen.value)return;closingByHistory=true;closeModal();closingByHistory=false;historyPushed=false;if(modalOpen.value){history.pushState({taroModal:true},'');historyPushed=true;}}
watch(confirmDialog,open=>{if(open)document.body.style.overflow='hidden';else if(!modalOpen.value)document.body.style.overflow='';});
watch(modalOpen,async open=>{document.body.style.overflow=(open||confirmDialog.value)?'hidden':'';if(open){previousFocus=document.activeElement;await nextTick();dialogEl.value?.focus();}else{await nextTick();previousFocus?.focus?.();}if(!__MINITOOL__){if(open&&!historyPushed){history.pushState({taroModal:true},'');historyPushed=true;}else if(!open&&historyPushed&&!closingByHistory){historyPushed=false;history.back();}}});
function keydown(e){
 if(confirmDialog.value){
  if(e.key==='Escape'){e.preventDefault();answerConfirm(false);return;}
  if(e.key==='Tab'){
   const items=confirmEl.value?.querySelectorAll('button:not(:disabled)');if(!items?.length)return;
   const first=items[0],last=items[items.length-1];
   if(e.shiftKey&&(document.activeElement===first||document.activeElement===confirmEl.value)){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
  return;
 }
 if(!modalOpen.value)return;
 if(e.key==='Escape'){const tag=e.target?.tagName;if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA')return;closeModal();}
 if(e.key==='Tab'){
 const items=dialogEl.value?.querySelectorAll('button:not(:disabled),a[href],input,select,[tabindex="0"]');if(!items?.length)return;
 const first=items[0],last=items[items.length-1];
 if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialogEl.value)){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 }
}
onMounted(async()=>{document.addEventListener('keydown',keydown);if(!__MINITOOL__)window.addEventListener('popstate',onPop);
 const [draft,last]=await Promise.all([readJson('taro-draft'),readJson('taro-last')]);
 if(draft&&Array.isArray(draft.deck)&&Array.isArray(draft.chosen)&&draft.chosen.length)draftState.value=draft;
 if(last&&Array.isArray(last.cards)&&last.cards.length)lastResult.value=cardsFromIndices(last.cards,last.orientations);
});
onUnmounted(()=>{document.removeEventListener('keydown',keydown);if(!__MINITOOL__)window.removeEventListener('popstate',onPop);document.body.style.overflow='';});
async function save(){
 if(busy.value)return;busy.value=true;message.value='';
 try{
 await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,4000))]);
 posterWarning.value=(document.fonts&&document.fonts.check&&!document.fonts.check('16px "Qingke Yuwei"'))?'字体未完全加载，分享图版式可能与预览不同':'';
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1440;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#eef3fb';ctx.fillRect(0,0,1080,1440);ctx.textAlign='center';ctx.fillStyle='#2f4a6b';ctx.font='48px "Brunella Script"';ctx.fillText('Cyanometer Tools',540,96);
 ctx.font='600 20px "Qingke Yuwei"';ctx.fillStyle='#4f6d92';ctx.fillText('作家塔罗',540,150);
 const snapshot=cards.value.map(c=>({...c}));
 const n=snapshot.length,w=n===1?430:285,h=w*1.6,gap=25,start=(1080-n*w-(n-1)*gap)/2,y=n===1?240:350;
 for(let j=0;j<n;j++){
 const c=snapshot[j],x=start+j*(w+gap),image=await loadImage(art(c.index));
 ctx.save();if(c.reversed){ctx.translate(x+w,y+h);ctx.rotate(Math.PI);ctx.drawImage(image,0,0,w,h);}else ctx.drawImage(image,x,y,w,h);ctx.restore();
 const caption=readingCaption(c,positions.value[j]);
 let cy=y+h+42;
 const drawLine=(value,size,color,weight='400')=>{ctx.font=`${weight} ${size}px "Qingke Yuwei"`;ctx.fillStyle=color;const measured=ctx.measureText(value).width;if(measured>w-12)ctx.font=`${weight} ${size*(w-12)/measured}px "Qingke Yuwei"`;ctx.fillText(value,x+w/2,cy);};
 drawLine(caption[0],16,'#8a5a00','600');cy+=22;
 const quote=getCard(c.index).quote;ctx.font='22px "Qingke Yuwei"';
 const chars=Array.from(quote),maxW=w-16,qlines=[];let qline='',truncated=false;
 for(const ch of chars){const test=qline+ch;if(ctx.measureText(test).width>maxW&&qline){qlines.push(qline);qline=ch;if(qlines.length===3){truncated=true;qline='';break;}}else qline=test;}
 if(qline&&qlines.length<3)qlines.push(qline);
 if(truncated&&qlines.length)qlines[qlines.length-1]=qlines[qlines.length-1].slice(0,-1)+'…';
 qlines.forEach(line=>{ctx.font='22px "Qingke Yuwei"';ctx.fillStyle='#2f4a6b';ctx.fillText(line,x+w/2,cy);cy+=34;});
 cy+=4;
 drawLine(caption[1],18,'#2f4a6b','600');cy+=24;
 drawLine(caption[2],14,'#4f6d92');cy+=20;
 drawLine(caption[3],16,'#4f6d92');
 }
 ctx.fillStyle='#2f4a6b';ctx.font='20px "Qingke Yuwei"';ctx.fillText(posterFooter[0],540,1250);ctx.fillStyle='#4f6d92';ctx.font='14px "Qingke Yuwei"';ctx.fillText(posterFooter[1],540,1330);
 poster.value=canvas.toDataURL('image/png');posterOpen.value=true;
 }catch(e){message.value='图片生成失败，请重试。';}finally{busy.value=false;}
}
async function savePoster(){
 if(savingPoster.value||!poster.value)return;savingPoster.value=true;message.value='';const seq=++saveSeq.value;
 try{
 if(__MINITOOL__){
  const miniTool=window.xhs&&window.xhs.miniTool;
  if(!miniTool||typeof miniTool.saveImageToPhotosAlbum!=='function'){message.value='当前版本暂不支持保存图片，请升级小红书后重试。';return;}
  let filePath=poster.value;
  if(typeof miniTool.writeTempFile==='function'){try{const result=await miniTool.writeTempFile({data:poster.value});if(result&&result.filePath)filePath=result.filePath;}catch{}}
  await Promise.race([miniTool.saveImageToPhotosAlbum({filePath}),new Promise((_,reject)=>setTimeout(()=>reject(new Error('timeout')),15000))]);
  if(seq!==saveSeq.value)return;
  message.value='已保存到相册';
 }else{
  const a=document.createElement('a');a.href=poster.value;a.download='作家塔罗-文字的回信.png';document.body.appendChild(a);a.click();a.remove();
  message.value='已开始下载，请在浏览器下载列表查看';
 }
 }catch(e){if(seq===saveSeq.value)message.value=e&&e.message==='timeout'?'保存超时，请重试。':'保存失败，请重试。';}finally{savingPoster.value=false;}
}
async function publishNote(){
 if(publishing.value||!poster.value)return;
 const miniTool=window.xhs&&window.xhs.miniTool;
 if(!miniTool||typeof miniTool.postNote!=='function'){message.value='当前版本暂不支持发布笔记';return;}
 publishing.value=true;message.value='';
 try{
  const title=('作家塔罗 · '+(cards.value.length>1?'时间之流':'今日之牌')).slice(0,20);
  const body=cards.value.map(c=>`${cardTitle(c.index)}｜${getCard(c.index).author}：${getCard(c.index).quote}`).join('\n');
  const content=(body+'\n\n箴言与塔罗一同给予你启示').slice(0,1000);
  let mediaUrl=poster.value;
  if(typeof miniTool.writeTempFile==='function'){try{const tmp=await miniTool.writeTempFile({data:poster.value});if(tmp&&tmp.filePath)mediaUrl=tmp.filePath;}catch{}}
  await miniTool.postNote({title,content,pageType:'photo_publish',mediaInfo:{image_resources:[{url:mediaUrl}]}});
  message.value='已打开发布页，请确认发布';
 }catch(e){message.value='发布失败，请重试';}finally{publishing.value=false;}
}
</script>
<template>
<main class="observatory" :class="{'has-results':cards.length>0}">
 <header class="top" :inert="modalOpen||confirmDialog" :aria-hidden="modalOpen||confirmDialog"><a class="brand" href="#" @click.prevent="reset" aria-label="作家塔罗首页"><span class="brand-title" lang="en">Cyanometer Tools</span><span class="brand-subtitle">作家塔罗</span></a><nav class="header-actions" aria-label="页面导航"><button v-if="lastResult&&!cards.length" class="text-button" @click="openLast">上次解读</button><button v-if="cards.length" class="text-button" :disabled="busy" @click="reset">返回首页</button><button class="text-button" @click="library=true">牌册</button></nav></header>
 <section v-if="!cards.length" class="landing" :inert="modalOpen||confirmDialog" :aria-hidden="modalOpen||confirmDialog">
  <div class="introduction"><p class="date">{{today}}</p><h1 class="intro-lead">塔罗是人类智慧的结晶，<br>作家的作品亦是。</h1><p class="lede">我们为每位作家匹配了一张他/她的精神最能代表的塔罗，并制作了抽牌工具，望这些语句能指引你，帮你解开心中之郁结。</p></div>
  <div class="card-table writer-table" :class="{'preview-three':count===3}" :style="{'--tilt-x':tilt.x,'--tilt-y':tilt.y}" aria-hidden="true"><div class="table-ellipse"></div><img class="hero-card hero-left" :src="art(18)" alt=""><img class="hero-card hero-right" :src="art(19)" alt=""><img class="hero-card hero-center" :src="art(17)" alt=""></div>
  <section class="console" aria-label="设置抽牌"><DrawSettings v-model:count="count" /><button class="primary" :disabled="explore" @click="draw"><span class="draw-title">{{count===1?'邂逅':'跟随'}}<span>{{count===1?'抽一张 · 今日箴言':'抽三张 · 时间之流'}}</span></span><svg class="ui-icon draw-seal" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/></svg><svg class="ui-icon draw-corner" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></button><button class="tilt-toggle" :aria-pressed="tiltEnabled" :disabled="tiltRequesting" @click="toggleTilt"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l4 8-4 8-4-8z"/></svg> {{tiltEnabled?'倾斜感应已开':'开启倾斜互动'}}</button><p v-if="tiltStatus" class="tilt-status" role="status">{{tiltStatus}}</p></section>
 </section>
 <section v-else class="results" :class="{'has-reading':cards.length>1}" :inert="modalOpen||confirmDialog" :aria-hidden="modalOpen||confirmDialog">
  <div class="result-head"><h1 tabindex="-1">{{cards.length>1?'时间之流':'今日之牌'}}</h1></div>
  <div class="spread" :class="{single:cards.length===1}"><article v-for="(c,j) in cards" :key="c.index" class="drawn"><span class="position">{{positions[j]}} · {{c.reversed?'逆位':'正位'}}</span><button type="button" class="drawn-card" :class="{'is-face-down':!flippedCards[j]}" :aria-label="flippedCards[j]?'查看'+cardTitle(c.index)+'的牌意':'翻开'+positions[j]+'的牌'" @click="flipResult(c.index,c.reversed,j,$event)"><TiltCard :index="c.index" :reversed="c.reversed" :flipped="!!flippedCards[j]" :tilt="tilt"/><span v-if="!flippedCards[j]" class="result-flip-hint" aria-hidden="true">轻触翻牌</span></button><div class="card-copy"><h2>{{cardTitle(c.index)}}</h2><p>{{meaningFor(c)}}</p><button type="button" class="detail-link" @click="openDetail(c.index,$event,c.reversed)">查看牌意</button></div></article></div><div v-if="cards.length>1" class="reading-interpretation" aria-live="polite"><section v-for="block in readingBlocks" :key="block.label" class="reading-block"><h3>{{block.heading}}</h3><p>{{block.detail}}</p></section><p class="reading-cue">它们提示你：</p><p class="reading-closing">{{closingSummary}}</p></div>
  <div class="result-actions"><button class="primary save-button" :class="{'is-busy':busy}" :aria-busy="busy" :disabled="busy||!allFlipped" @click="save">{{busy?'正在生成…':'生成分享图'}}</button><button class="text-button" :disabled="busy" @click="draw">重抽</button></div><button class="tilt-toggle result-tilt" :aria-pressed="tiltEnabled" :disabled="tiltRequesting" @click="toggleTilt"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l4 8-4 8-4-8z"/></svg> {{tiltEnabled?'倾斜感应已开':'开启倾斜互动'}}</button><p class="result-note" role="status">{{allFlipped?message:'翻开全部牌后可生成分享图'}}</p>
 </section>
 <footer class="site-foot" :inert="modalOpen||confirmDialog" :aria-hidden="modalOpen||confirmDialog"><small>仅供娱乐与自我探索</small></footer>
 <Transition name="dialog-motion"><div v-if="modalOpen" class="modal-backdrop" :class="{'is-scene':explore}" @click.self="closeModal">
  <section ref="dialogEl" tabindex="-1" class="modal" :inert="!!confirmDialog" :class="{'scene-modal':explore,'detail-modal':detail!==null,'library-modal':library&&detail===null}" role="dialog" aria-modal="true" :aria-label="explore?'互动抽牌':(posterOpen&&poster)?'分享图片':detail!==null?'作家牌解读':'作家牌册'">
   <button class="close" aria-label="关闭" @click="closeModal">×</button>
   <div :key="explore?'scene':poster?'poster':detail!==null?'detail-'+detail:'library'" class="modal-content" :class="{'content-reveal':!explore}"><template v-if="explore"><DrawExperience :count="count" :reverse="true" :draft="pendingDraft" :motion="motion" :tilt="tilt" :tilt-enabled="tiltEnabled" :tilt-status="tiltStatus" @toggle-tilt="toggleTilt" @progress="drawDirty=$event" @state="onDrawState" @complete="complete"/></template>
   <template v-else-if="posterOpen&&poster"><img class="poster-image" :src="poster" alt="作家塔罗分享图"><p class="poster-warning" role="status">{{posterWarning||' '}}</p><button class="primary download" :class="{'is-busy':savingPoster}" :disabled="savingPoster" @click="savePoster">{{savingPoster?'正在保存…':(MINI_TOOL?'保存到相册':'下载图片')}}</button><button v-if="MINI_TOOL" type="button" class="text-button publish-note" :disabled="publishing" @click="publishNote">{{publishing?'正在打开…':'发布笔记'}}</button><p class="poster-status" role="status">{{message||' '}}</p></template>
   <template v-else-if="detail!==null"><button v-if="library" class="text-button detail-back" @click="backToLibrary">← 返回牌册</button><img class="detail-card" :class="{reversed:detailReversed}" :src="art(detail)" :alt="cardTitle(detail)+' / '+getCard(detail).author" width="600" height="960"><blockquote class="detail-quote">“{{getCard(detail).quote}}”</blockquote><p class="detail-author">{{getCard(detail).author}} · {{detailReversed?'逆位':'正位'}}</p><div class="card-meanings"><p><span>牌意</span><i aria-hidden="true">/</i>{{detailReversed?cardMeaning(detail).reversed:cardMeaning(detail).upright}}</p></div></template>
   <template v-else><h2>作家牌册</h2><div class="library-search-wrap"><input v-model="search" type="search" class="library-search" aria-label="搜索作家或牌面" placeholder="搜索作家、牌名或句子"><button v-if="search" type="button" class="search-clear" @click="search=''">清除</button></div><div class="library-filter" role="group" aria-label="牌组筛选"><span class="filter-label">筛选</span><template v-for="(s,i) in ['全部',...suits]" :key="s"><button :aria-pressed="filter===s" @click="filter=s">{{s}}</button></template></div><div v-if="filtered.length" class="token-library"><button v-for="c in filtered" :key="c.index" :data-index="c.index" @click="openDetail(c.index,$event)" :aria-label="cardTitle(c.index)+' / '+c.author"><span class="library-token"><img :src="cardTokenUrl(c.index)" alt="" width="90" height="90" loading="lazy"><b v-if="minorNumeral(c.index)" class="minor-numeral" aria-hidden="true">{{minorNumeral(c.index)}}</b></span><span class="library-label"><span class="library-title">{{cardTitle(c.index)}}</span><span class="library-author">{{c.author}}</span></span></button></div><p v-if="!filtered.length" class="empty-search" role="status">没有找到，试试其他作家或关键词。</p></template>
  </div></section>
 </div>
</Transition>
<div v-if="confirmDialog" class="confirm-backdrop" @click.self="answerConfirm(false)">
 <section ref="confirmEl" tabindex="-1" class="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-message">
  <p id="confirm-message">{{confirmDialog.message}}</p>
  <div class="confirm-actions"><button type="button" class="confirm-cancel" @click="answerConfirm(false)">取消</button><button type="button" class="confirm-ok" @click="answerConfirm(true)">确定</button></div>
 </section>
</div>
</main>
</template>
