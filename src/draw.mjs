import {writerDeck} from './writers.mjs';
export function randomInt(max) {
 const a = new Uint32Array(1); const limit = Math.floor(4294967296/max)*max;
 do {crypto.getRandomValues(a);} while(a[0]>=limit);
 return a[0]%max;
}
export function drawCards(count, reversed=true) {
 if(count!==1 && count!==3) throw new Error('请选择一张或三张');
 const deck=Array.from({length:writerDeck.length},(_,i)=>i);
 return Array.from({length:count},()=>({index:deck.splice(randomInt(deck.length),1)[0],reversed:reversed && randomInt(2)===1}));
}

export function shuffledDeck(reversed=true) {
 const deck=writerDeck.map(c=>({index:c.index,reversed:reversed&&randomInt(2)===1}));
 for(let i=deck.length-1;i>0;i--){const j=randomInt(i+1);[deck[i],deck[j]]=[deck[j],deck[i]];}
 return deck;
}
