import {ref,onUnmounted} from 'vue';

// 小工具容器禁用 Web 传感器事件，倾斜互动改用平台陀螺仪 API（客户端 9.50+）。
function gyroscopeApi(){
 const miniTool=window.xhs&&window.xhs.miniTool;
 if(!miniTool)return null;
 const names=['startGyroscope','stopGyroscope','onGyroscopeChange','offGyroscopeChange'];
 return names.every(name=>typeof miniTool[name]==='function')?miniTool:null;
}

export function useTilt(){
 const enabled=ref(false),requesting=ref(false),status=ref(''),tilt=ref({x:0,y:0}),motion=ref(0);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let api=null,last=0,decayTimer,suspended=false;
 const clamp=v=>Math.max(-1,Math.min(1,v));
 function reset(){motion.value=0;tilt.value={x:0,y:0};last=0;}
 function read(frame){
 if(document.hidden||reduced.matches||!frame)return;
 const now=performance.now(),dt=last?Math.min(now-last,100):16;last=now;
 const ax=Number(frame.x)||0,ay=Number(frame.y)||0,az=Number(frame.z)||0;
 // 角速度（rad/s）驱动牌面倾斜，静止时缓慢回正。
 tilt.value={
  x:clamp(tilt.value.x*.82+clamp(ay*.06)*.18),
  y:clamp(tilt.value.y*.82+clamp(-ax*.06)*.18),
 };
 motion.value=Math.min(1,motion.value*.6+Math.min(1,Math.hypot(ax,ay,az))*.4);
 clearTimeout(decayTimer);decayTimer=setTimeout(reset,180);
 }
 function stop(){
 if(api){try{api.offGyroscopeChange(read)}catch{};try{Promise.resolve(api.stopGyroscope()).catch(()=>{})}catch{}}
 clearTimeout(decayTimer);api=null;enabled.value=false;status.value='';reset();suspended=false;
 }
 async function toggle(){
 if(requesting.value)return;
 if(enabled.value){stop();return;}
 if(reduced.matches){status.value='系统已开启减少动态效果';return;}
 const sensor=gyroscopeApi();
 if(!sensor){status.value='当前版本暂不支持倾斜感应，仍可正常抽牌';return;}
 requesting.value=true;
 try{
  sensor.onGyroscopeChange(read);
  await sensor.startGyroscope({interval:'ui'});
  api=sensor;enabled.value=true;status.value='轻轻倾斜手机';
 }catch(err){
  try{sensor.offGyroscopeChange(read)}catch{}
  const code=err&&(err.errCode??err.code);
  const detail=err&&(err.errMsg||err.message);
  status.value=code===10002
   ?'这台设备没有可用的陀螺仪，仍可正常抽牌'
   :(detail?'陀螺仪启动失败：'+detail:'陀螺仪启动失败，请检查小红书运动与健身权限');
 }finally{requesting.value=false;}
 }
 function suspend(){last=0;motion.value=0;tilt.value={x:0,y:0};suspended=true;clearTimeout(decayTimer);if(enabled.value&&api){try{Promise.resolve(api.stopGyroscope()).catch(()=>{})}catch{}}}
function resume(){if(!suspended)return;suspended=false;if(enabled.value&&api){try{Promise.resolve(api.startGyroscope({interval:'ui'})).catch(()=>{})}catch{}}}
function visibility(){document.hidden?suspend():resume();}
 function preference(){if(reduced.matches)stop();}
 document.addEventListener('visibilitychange',visibility);
 reduced.addEventListener('change',preference);
 onUnmounted(()=>{stop();document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',preference);});
 return {enabled,requesting,status,tilt,motion,toggle};
}
