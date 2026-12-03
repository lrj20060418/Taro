import {ref,onUnmounted} from 'vue';
export function useTilt(){
 const enabled=ref(false),requesting=ref(false),status=ref(''),tilt=ref({x:0,y:0});
 let baseline=null,last=0,timer;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function stop(){window.removeEventListener('deviceorientation',read);clearTimeout(timer);enabled.value=false;baseline=null;tilt.value={x:0,y:0};}
 function read(e){
 if(document.hidden||reduced.matches||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
 clearTimeout(timer);status.value='';
 if(!baseline)baseline={beta:e.beta,gamma:e.gamma};
 const now=performance.now();if(now-last<33)return;last=now;
 const angle=(screen.orientation?.angle||0)*Math.PI/180;
 const dx=e.gamma-baseline.gamma,dy=e.beta-baseline.beta;
 const x=Math.max(-1,Math.min(1,(dx*Math.cos(angle)+dy*Math.sin(angle))/25));
 const y=Math.max(-1,Math.min(1,(dy*Math.cos(angle)-dx*Math.sin(angle))/25));
 tilt.value={x:tilt.value.x*.65+x*.35,y:tilt.value.y*.65+y*.35};
 }
 async function toggle(){
 if(requesting.value)return;
 if(enabled.value){stop();status.value='';return;}
 if(reduced.matches){status.value='系统已开启减少动态效果';return;}
 if(!isSecureContext){status.value='倾斜互动需要 HTTPS';return;}
 if(!window.DeviceOrientationEvent){status.value='当前设备不支持倾斜感应';return;}
 requesting.value=true;
 try{
 if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted'){status.value='未开启动作权限，仍可正常抽牌';return;}
 baseline=null;enabled.value=true;status.value='轻轻倾斜手机';
 window.addEventListener('deviceorientation',read,{passive:true});
 timer=setTimeout(()=>{stop();status.value='未检测到传感器，可稍后重试';},4000);
 }catch{status.value='无法开启倾斜感应，请检查浏览器权限';}
 finally{requesting.value=false;}
 }
 function suspend(){baseline=null;tilt.value={x:0,y:0};}
 function preference(){if(reduced.matches)stop();}
 document.addEventListener('visibilitychange',suspend);
 window.addEventListener('orientationchange',suspend);
 reduced.addEventListener('change',preference);
 onUnmounted(()=>{stop();document.removeEventListener('visibilitychange',suspend);window.removeEventListener('orientationchange',suspend);reduced.removeEventListener('change',preference);});
 return {enabled,requesting,status,tilt,toggle};
}
