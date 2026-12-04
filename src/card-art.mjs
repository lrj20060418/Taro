const cardUrls=import.meta.glob('./assets/cards/*.webp',{eager:true,query:'?url',import:'default'});
const tokenUrls=import.meta.glob([
 './assets/collage/major-*.png',
 './assets/collage/wands.png',
 './assets/collage/cups.png',
 './assets/collage/swords.png',
 './assets/collage/pentacles.png',
],{eager:true,query:'?url',import:'default'});
export function cardArtUrl(index) {
  if(!Number.isInteger(index)||index<0||index>77)throw new RangeError('Unknown card');
  const filename=String(index).padStart(2,'0');
  return cardUrls[`./assets/cards/${filename}.webp`];
}
export const cardBackUrl=cardUrls['./assets/cards/back.webp'];
const suitTokens=['wands','cups','swords','pentacles'].map(name=>tokenUrls[`./assets/collage/${name}.png`]);
export function cardTokenUrl(index) {
 if(!Number.isInteger(index)||index<0||index>77)throw new RangeError('Unknown card');
 if(index>=22)return suitTokens[Math.floor((index-22)/14)];
 const number=String(index).padStart(2,'0');
 return tokenUrls[`./assets/collage/major-${number}.png`];
}
