<script setup>
import {onMounted,onUnmounted,ref} from 'vue';
import * as THREE from 'three';
import {getCard,cardSvg,svgUrl} from '../writers.mjs';
const props=defineProps({selection:{type:Array,default:()=>[]},tilt:{type:Object,default:()=>({x:0,y:0})}}),emit=defineEmits(['complete']),host=ref(null),caption=ref('风起，书页向你而来');
const printing=ref(false);
const mobile=matchMedia('(pointer: coarse)').matches||innerWidth<700;
let renderer,geometry,texture,frame,observer,revealed=false,disposed=false;
const materials=[],clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
function finish(){emit('complete')}
function contextLost(e){e.preventDefault();finish()}
function release(){renderer?.domElement.removeEventListener('webglcontextlost',contextLost);cancelAnimationFrame(frame);observer?.disconnect();geometry?.dispose();texture?.dispose();materials.forEach(m=>m.dispose());renderer?.dispose();renderer?.domElement.remove()}
onUnmounted(()=>{disposed=true;release()});
onMounted(()=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
 try{
 renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});host.value.appendChild(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',contextLost);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(46,1,.1,80);camera.position.z=12;
 geometry=new THREE.PlaneGeometry(1.28,1.95,12,18);
 const paper=document.createElement('canvas');paper.width=256;paper.height=384;const ctx=paper.getContext('2d');
 ctx.fillStyle='#e9eff0';ctx.fillRect(0,0,256,384);
 for(let i=0;i<10000;i++){ctx.fillStyle=`rgba(35,65,85,${Math.abs(Math.sin(i*127.1))*.07})`;ctx.fillRect(i*73%256,i*137%384,1,1)}
 ctx.strokeStyle='#7895a4';ctx.strokeRect(15,15,226,354);ctx.textAlign='center';ctx.fillStyle='#38596e';ctx.font='24px serif';ctx.fillText('作 家 塔 罗',128,172);ctx.font='14px serif';ctx.fillText('一 页 · 一 遇',128,210);
 for(let j=0;j<5;j++){ctx.fillStyle='#a5b8c1';ctx.fillRect(62,258+j*12,132-j%3*18,1)}texture=new THREE.CanvasTexture(paper);texture.colorSpace=THREE.SRGBColorSpace;
 const image=new Image();image.onload=()=>{if(disposed)return;ctx.clearRect(0,0,256,384);ctx.fillStyle='#edf4f7';ctx.fillRect(0,0,256,384);ctx.globalAlpha=.72;ctx.drawImage(image,0,0,256,384);ctx.globalAlpha=1;texture.needsUpdate=true};image.src=svgUrl(cardSvg(0,true));
 const total=mobile?18:32;
 const pages=Array.from({length:total},(_,i)=>{
 const m=new THREE.ShaderMaterial({uniforms:{map:{value:texture},time:{value:0},bend:{value:0},alpha:{value:0},seed:{value:i*1.7}},
 vertexShader:`varying vec2 vUv;varying float shade;uniform float time,bend,seed;void main(){vUv=uv;vec3 p=position;float w=sin(p.y*2.5+time*7.+seed);p.z+=bend*(p.x*p.x*.65+w*.16);p.x+=bend*sin(p.y*2.+time*4.+seed)*.06;shade=.995+w*bend*.005;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform sampler2D map;uniform float alpha;varying vec2 vUv;varying float shade;void main(){vec4 c=texture2D(map,vUv);gl_FragColor=vec4(c.rgb*shade,c.a*alpha);
#include <colorspace_fragment>
}`,side:THREE.DoubleSide,transparent:true,depthWrite:false});
 materials.push(m);const page=new THREE.Mesh(geometry,m);scene.add(page);return page});
 const resize=()=>{if(!host.value)return;const {width,height}=host.value.getBoundingClientRect();renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.25:1.5,Math.sqrt((mobile?850000:1800000)/Math.max(width*height,1))));renderer.setSize(width,height);camera.aspect=width/Math.max(height,1);camera.updateProjectionMatrix()};observer=new ResizeObserver(resize);observer.observe(host.value);resize();
 let elapsed=0,last=performance.now(),lastPaint=0,cleared=false;const target=new THREE.Vector3();
 function tick(now){
 if(disposed)return;const delta=now-last;last=now;if(document.hidden){frame=requestAnimationFrame(tick);return}elapsed+=Math.min(delta,100);const t=elapsed/1000;if(t>7.2){finish();return}
 if(now-lastPaint<(mobile?1000/30:1000/60)){frame=requestAnimationFrame(tick);return}lastPaint=now;
 if(t>3.3&&!revealed){revealed=true;printing.value=true}
 caption.value=t<2.4?'风起，书页向你而来':t<3.3?'有些文字，正为你停留':'墨落成诗，此刻有了回响';
 // Once the ink reveal starts, stop WebGL work; only the CSS impression remains.
 if(t>3.6){if(!cleared){renderer.clear();cleared=true}frame=requestAnimationFrame(tick);return}
 const gather=smooth(t/1.1),escape=smooth((t-2.3)/1.1);
 pages.forEach((p,i)=>{const chosen=i<props.selection.length,a=i*2.399+t*(1.8+i%3*.14),r=1.1+i%7*.38,edge=i%2?-1:1;
 p.position.set(Math.cos(a)*r*gather+edge*12*(1-gather),(Math.sin(a)*r*.55+(i/total-.5)*3)*gather+(i%3-1)*8*(1-gather),Math.sin(a)*2.8-2);
 p.rotation.set(Math.sin(a)*.4,Math.cos(a)*.65,-.48+Math.sin(a+i)*.48);
 if(chosen){const pull=smooth((t-1.9)/1.1);target.set((i-(props.selection.length-1)/2)*1.5,0,3);p.position.lerp(target,pull);p.rotation.x*=1-pull;p.rotation.y*=1-pull;p.rotation.z*=1-pull}
 else{p.position.x+=edge*escape*13;p.position.z+=escape*8;p.rotation.z+=edge*escape*1.3}
 p.material.uniforms.time.value=t;p.material.uniforms.bend.value=(1-(chosen?escape:0))*.85;p.material.uniforms.alpha.value=smooth((t-i*.012)/.45)*(1-smooth((t-(chosen?3:2.7))/.5))});
 camera.position.set(Math.sin(t*.7)*.32+props.tilt.x*.18,-.12+t*.055+props.tilt.y*.12,12-smooth(t/3)*1.6);camera.lookAt(0,0,0);renderer.render(scene,camera);frame=requestAnimationFrame(tick)}
 frame=requestAnimationFrame(tick);
 }catch{release();finish()}
});
</script>
<template><div class="page-storm"><div v-if="printing" class="printed-spread" :class="{single:selection.length===1}"><article v-for="(c,j) in selection" :key="c.index" class="printed-card" :style="{'--j':j,'--count':selection.length}" :class="{reversed:c.reversed}"><span class="printed-number">{{getCard(c.index).num}} · {{getCard(c.index).title}}</span><h2>{{getCard(c.index).author}}</h2><blockquote>“{{getCard(c.index).quote}}”</blockquote><small>{{getCard(c.index).keywords}}</small></article></div><div ref="host" class="storm-canvas" aria-hidden="true"/><div class="ink-pool" aria-hidden="true"><i v-for="n in 7" :key="n" :style="{'--n':n}"/></div><div class="ink-letters" aria-hidden="true"><span v-for="(letter,i) in '风月山海时间星辰文字相遇'" :key="i" :style="{'--i':i}">{{letter}}</span></div><p role="status">{{caption}}</p></div></template>
<style scoped>
.page-storm{position:relative;width:100%;height:100svh;z-index:1;overflow:hidden;pointer-events:none;background:#dce7ec;animation:storm-veil 7.2s linear both;color:#294b60}.storm-canvas{position:absolute;inset:0}.storm-canvas :deep(canvas){display:block}.page-storm p{position:absolute;bottom:8%;width:100%;text-align:center;font:16px 'Songti SC',serif;letter-spacing:.18em;animation:storm-caption 7.2s both}
.ink-pool{position:absolute;left:50%;top:45%;width:1px;height:1px;animation:ink-arrive 2.3s 2.7s both}.ink-pool i{position:absolute;width:240px;height:210px;left:-120px;top:-105px;border-radius:43% 57% 64% 36% / 58% 40% 60% 42%;background:radial-gradient(ellipse,#183d54aa,#416b8580 40%,#64899a25 65%,transparent 72%);transform:rotate(calc(var(--n)*51deg)) translate(calc(var(--n)*5px),calc(var(--n)*3px))}.ink-letters{position:absolute;left:50%;top:45%}.ink-letters span{position:absolute;font:18px serif;opacity:0;animation:ink-gather 1.15s calc(2.65s + var(--i)*.035s) both;--angle:calc(var(--i)*29deg)}
@keyframes storm-veil{0%,100%{background:#e7eff3}}@keyframes storm-caption{0%,82%{opacity:1}100%{opacity:0}}@keyframes ink-arrive{0%{opacity:0;transform:scale(.02)}25%{opacity:1;transform:scale(.7)}55%{opacity:1;transform:scale(1.8)}100%{opacity:0;transform:scale(2.6)}}@keyframes ink-gather{0%{opacity:0;transform:rotate(var(--angle)) translateX(230px) rotate(calc(-1*var(--angle)))}25%{opacity:.7}100%{opacity:0;transform:rotate(calc(var(--angle) + 75deg)) translateX(0) scale(.2)}}.printed-spread{position:absolute;inset:15% 5% 17%;display:flex;gap:clamp(8px,2vw,24px);align-items:center;justify-content:center;z-index:2}.printed-card{position:relative;flex:1;max-width:230px;aspect-ratio:5/8;padding:24px 16px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;background:#edf3f5;color:#244757;border:1px solid #86a5b4;box-shadow:0 5px 14px #24475708;animation:print-separate 1.5s cubic-bezier(.22,1,.36,1) both;animation-delay:calc(var(--j)*100ms)}.printed-card:after{content:'';position:absolute;inset:7px;border:1px solid #a5bdc8;pointer-events:none}.printed-card h2{font:clamp(14px,2.3vw,25px) 'Songti SC',serif;animation:print-ink .9s .6s both;overflow-wrap:anywhere}.printed-card blockquote{margin:14px 0;font:clamp(12px,1.8vw,20px)/1.9 'Songti SC',serif;animation:print-ink 1.2s 1s both}.printed-number,.printed-card small{font-size:10px;line-height:1.8;animation:print-ink .9s .2s both}.printed-card.reversed{--turn:180deg}.printed-spread.single .printed-card{max-width:260px;padding:32px 24px}.printed-spread.single h2{font-size:26px}.printed-spread.single blockquote{font-size:21px}@keyframes print-separate{0%{opacity:0;transform:translateX(calc((var(--count) - 1 - var(--j)*2)*55%)) scale(.65) rotate(var(--turn,0deg))}35%{opacity:1}100%{opacity:1;transform:translateX(0) scale(1) rotate(var(--turn,0deg))}}@keyframes print-ink{from{opacity:0;clip-path:inset(0 0 100%)}to{opacity:1;clip-path:inset(0)}}@media(max-width:600px){.printed-card{padding:18px 9px}.printed-card blockquote{font-size:12px;line-height:1.65}.printed-card h2{font-size:15px}.printed-card small{font-size:9px}.printed-spread{inset:15% 3% 17%}}@media(prefers-reduced-motion:reduce){.page-storm{display:none}}
</style>
