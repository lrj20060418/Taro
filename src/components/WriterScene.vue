<script setup>
import {ref,onMounted,onUnmounted,watch} from 'vue';
import * as THREE from 'three';
import {cardSvg,svgUrl} from '../writers.mjs';

const props=defineProps({selection:{type:Array,default:()=>[]},tilt:{type:Object,default:()=>({x:0,y:0})}});
const emit=defineEmits(['complete','ready','draw']);
const host=ref(null), stage=ref('正在展开书页'), failed=ref(false), ready=ref(false);
let revealScene; let renderer,scene,camera,frame,observer,ring,orbit,points,selected=[],ringCards=[],alive=true,last=0,elapsed=0,phase=0,angle=0,drag=false,pointerX=0,velocity=0,finished=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile=matchMedia('(pointer: coarse)').matches || innerWidth<700;
const resources=new Set();
const own=x=>(resources.add(x),x);
const smooth=x=>{x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};
async function texture(index,back=false){
 const image=new Image();image.src=svgUrl(cardSvg(index,back));
 await image.decode();
 if(!alive)return null;
 const tex=own(new THREE.Texture(image));tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;return tex;
}
function finish(){if(finished || !props.selection.length)return;finished=true;emit('complete');}
async function startDraw(){
 if(!ready.value || !props.selection.length || selected.length)return;
 phase=0;finished=false;stage.value='书页环绕，寻找与你相遇的句子';
 if(failed.value)return;
 let textures;try{textures=await Promise.all(props.selection.map(c=>texture(c.index)));}catch(e){failed.value=true;phase=0;return;}
 if(!alive)return;
 props.selection.forEach((c,j)=>{
 const group=new THREE.Group();
 const front=own(new THREE.MeshBasicMaterial({map:textures[j],side:THREE.FrontSide}));
 const back=own(new THREE.MeshBasicMaterial({map:ringCards[0].material.map,side:THREE.FrontSide}));
 const geometry=own(new THREE.PlaneGeometry(1.5,2.4));
 const face=new THREE.Mesh(geometry,front),rear=new THREE.Mesh(geometry,back);rear.rotation.y=Math.PI;rear.position.z=-.012;
 group.add(face,rear);group.visible=false;revealScene.add(group);selected.push(group);
 });
 phase=0;
}
watch(()=>props.selection,startDraw);
function size(){
 if(!renderer || !host.value)return;
 const w=host.value.clientWidth,h=host.value.clientHeight;
 const ratio=Math.min(devicePixelRatio||1,mobile?1.25:1.6,Math.sqrt((mobile?850000:1800000)/(w*h)));
 renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=w/h<.8?15:8;camera.updateProjectionMatrix();
}
function pointerDown(e){if(props.selection.length)return;drag=true;pointerX=e.clientX;host.value?.setPointerCapture(e.pointerId);}
function pointerMove(e){if(!drag)return;velocity=(e.clientX-pointerX)*.005;angle+=velocity;pointerX=e.clientX;}
function pointerUp(){drag=false;}
onMounted(async()=>{
 try{
 renderer=new THREE.WebGLRenderer({alpha:false,antialias:!mobile,powerPreference:'low-power'});
 renderer.setClearColor('#e7eff3');host.value.appendChild(renderer.domElement);
 renderer.domElement.addEventListener('webglcontextlost',contextLost);
 scene=new THREE.Scene();revealScene=new THREE.Scene();scene.fog=new THREE.Fog('#e7eff3',13,28);
 camera=new THREE.PerspectiveCamera(40,1,.1,50);camera.position.set(0,1,8);camera.lookAt(0,0,0);
 ring=new THREE.Group();scene.add(ring);
 const map=await texture(0,true);if(!alive)return;
 const material=own(new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,transparent:true}));
 const geo=own(new THREE.PlaneGeometry(.9,1.44));
 for(let j=0;j<22;j++){const mesh=new THREE.Mesh(geo,material);mesh.userData.theta=j/22*Math.PI*2;ring.add(mesh);ringCards.push(mesh);}
 orbit=new THREE.Group();scene.add(orbit);
 for(let k=0;k<3;k++){
 const pts=Array.from({length:129},(_,j)=>{const a=j/128*Math.PI*2;return new THREE.Vector3(Math.cos(a)*(3.7+k*.45),Math.sin(a)*(3.7+k*.45),0)});
 const line=new THREE.Line(own(new THREE.BufferGeometry().setFromPoints(pts)),own(new THREE.LineBasicMaterial({color:k===1?'#87acbe':'#b2cbd7',transparent:true,opacity:.55})));
 line.rotation.x=.8+k*.24;line.rotation.z=k*.5;orbit.add(line);
 }
 const positions=new Float32Array(60*3);
 for(let j=0;j<60;j++){const a=j*2.399;positions[j*3]=Math.cos(a)*(3+j%7*.4);positions[j*3+1]=Math.sin(a)*3;positions[j*3+2]=-2-j%5;}
 const pointGeo=own(new THREE.BufferGeometry());pointGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
 points=new THREE.Points(pointGeo,own(new THREE.PointsMaterial({color:'#5d93ab',size:.028,transparent:true,opacity:.6})));scene.add(points);
 size();observer=new ResizeObserver(size);observer.observe(host.value);
 }catch(e){failed.value=true;renderer?.domElement.remove();}
 ready.value=true;stage.value=failed.value?'轻量书页已就绪':'滑动书页，让思绪慢慢展开';emit('ready');await startDraw();
 last=performance.now();
 function tick(now){
 if(!alive)return;frame=requestAnimationFrame(tick);
 if(document.hidden){last=now;return;}
 const delta=now-last;if(delta<(mobile?1000/30:1000/45))return;
 const dt=Math.min(delta/1000,.08);last=now;elapsed+=dt;
 const drawing=props.selection.length>0;
 if(drawing && (failed.value || selected.length===props.selection.length))phase+=dt;
 if(drawing){stage.value=phase<1.6?'书页环绕，寻找与你相遇的句子':phase<3.3?'有些文字，正向你而来':'把这一句，留给此刻的自己';if(phase>((reduced || failed.value) ? .9 : 6.1)){finish();return;}}
 if(failed.value)return;
 if(!reduced){
 if(!drag){angle+=dt*(drawing?2.8*(1-smooth(phase/2.85)):.075)+velocity;velocity*=.87;}
 ring.rotation.x=props.tilt.y*.09;ring.rotation.y=angle+props.tilt.x*.14;ring.rotation.z=drawing?-.08*(1-smooth(phase/2.4)):-.08;
 orbit.rotation.x=props.tilt.y*.08;orbit.rotation.y=props.tilt.x*.1;orbit.rotation.z=elapsed*.028;points.rotation.z=-elapsed*.015;
 }
 const settle=drawing?smooth((phase-3.5)/1.3):0;
 ring.scale.setScalar(1-settle*.12);
 ring.position.set(0,-settle*.35,-settle*1.6);
 if(ringCards.length)ringCards[0].material.opacity=1-settle;
 ringCards.forEach(mesh=>{const a=mesh.userData.theta;mesh.position.set(Math.sin(a)*3.2,Math.sin(a)*.55,Math.cos(a)*3.2-1.5);mesh.rotation.y=a;});
 ring.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 if(drawing){
 ring.visible=settle<1;
 orbit.children.forEach(line=>{line.material.opacity=.55*(1-settle*.7)});
 selected.forEach((mesh,j)=>{
 const delay=j*.16,launch=2.8+delay,travel=smooth((phase-launch)/1.15),flip=smooth((phase-4.15-delay)/.65);
 mesh.visible=phase>=launch;
 if(!mesh.visible)return;
 if(!mesh.userData.origin){
 // Select a real front-facing slot; hide that slot as its matching back leaves the ring.
 const available=ringCards.filter(card=>card.visible);
 available.sort((a,b)=>b.getWorldPosition(new THREE.Vector3()).z-a.getWorldPosition(new THREE.Vector3()).z);
 const front=available.slice(0,7).sort((a,b)=>a.getWorldPosition(new THREE.Vector3()).x-b.getWorldPosition(new THREE.Vector3()).x);
 const slot=front[Math.min(front.length-1,Math.floor((j+.5)*front.length/selected.length))];
 mesh.userData.origin=slot.getWorldPosition(new THREE.Vector3());
 mesh.userData.originRotation=slot.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI));
 mesh.userData.originScale=slot.getWorldScale(new THREE.Vector3()).x*.6;
 slot.visible=false;
 }
 const n=selected.length,distance=6.2;
 const height=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*distance;
 const scale=Math.min(n===1?1.05:1,height*camera.aspect*.88/(n*1.5+(n-1)*.18),height*.60/2.4);
 const end=camera.localToWorld(new THREE.Vector3((j-(n-1)/2)*1.68*scale,0,-distance));
 const origin=mesh.userData.origin;
 const control=origin.clone().lerp(end,.45).addScaledVector(new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion),.55);
 mesh.position.copy(origin).multiplyScalar((1-travel)**2).addScaledVector(control,2*(1-travel)*travel).addScaledVector(end,travel*travel);
 mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.userData.originScale,scale,travel));
 const backRotation=camera.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI));
 mesh.quaternion.slerpQuaternions(mesh.userData.originRotation,backRotation,travel);
 if(flip>0){
 const turn=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.PI*(1-flip),(props.selection[j].reversed?Math.PI:0)*flip));
 mesh.quaternion.copy(camera.quaternion).multiply(turn);
 }
 });
 }
 if(!reduced || drawing || elapsed<.15){
 renderer.autoClear=true;renderer.render(scene,camera);
 // Separate depth pass keeps selected cards in front of the retreating ring.
 renderer.autoClear=false;renderer.clearDepth();renderer.render(revealScene,camera);
 renderer.autoClear=true;
 }
 }
 frame=requestAnimationFrame(tick);
});
function contextLost(e){e.preventDefault();failed.value=true;stage.value='切换到轻量书页';}
onUnmounted(()=>{
 alive=false;cancelAnimationFrame(frame);observer?.disconnect();
 renderer?.domElement.removeEventListener('webglcontextlost',contextLost);
 resources.forEach(x=>x.dispose());renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove();
});
</script>
<template>
 <div class="writer-scene" :class="{'is-drawing':selection.length>0}">
  <div ref="host" class="writer-scene-canvas" @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerUp" @pointercancel="pointerUp" aria-label="作家塔罗三维书页牌阵"></div>
  
  <div v-if="failed" class="scene-fallback" aria-hidden="true"><img v-for="i in 3" :key="i" :src="svgUrl(cardSvg(i,true))" alt=""></div>
  
  
 </div>
</template>








