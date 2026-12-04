export function angularDelta(a,b){return ((a-b+540)%360)-180;}
export function motionIntensity(previous,current,elapsed){
 if(!previous||elapsed<=0||elapsed>250)return 0;
 const velocity=Math.hypot(angularDelta(current.beta,previous.beta),angularDelta(current.gamma,previous.gamma))*1000/elapsed;
 return Math.max(0,Math.min(1,(velocity-8)/150));
}
export function shuffleSpeed(intensity){return 1+Math.max(0,Math.min(1,intensity))*1.8;}
