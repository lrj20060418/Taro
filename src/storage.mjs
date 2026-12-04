// 小工具正常业务只用容器 Storage（9.46+）；SDK 缺失时不回退浏览器存储。
// 网页版使用 localStorage。
function isMini(){return typeof window!=='undefined'&&!!window.xhs;}
function miniStorage(){
 const miniTool=window.xhs&&window.xhs.miniTool;
 if(!miniTool)return null;
 return typeof miniTool.getStorage==='function'&&typeof miniTool.setStorage==='function'?miniTool:null;
}
export async function readJson(key){
 try{
  if(isMini()){
   const store=miniStorage();if(!store)return null;
   const result=await store.getStorage({key});const data=result&&result.data;return data?JSON.parse(data):null;
  }
  const raw=localStorage.getItem(key);return raw?JSON.parse(raw):null;
 }catch{return null;}
}
export async function writeJson(key,value){
 try{
  const data=JSON.stringify(value);
  if(isMini()){
   const store=miniStorage();if(!store)return false;
   await store.setStorage({key,data});return true;
  }
  localStorage.setItem(key,data);return true;
 }catch{return false;}
}
export async function removeKey(key){
 try{
  if(isMini()){
   const store=miniStorage();if(!store)return;
   if(typeof store.removeStorage==='function')await store.removeStorage({key});return;
  }
  localStorage.removeItem(key);
 }catch{}
}
