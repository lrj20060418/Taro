export function cardArtUrl(index) {
  if(!Number.isInteger(index)||index<0||index>77)throw new RangeError('Unknown card');
  const filename=String(index).padStart(2,'0');
  return new URL(`./assets/cards/${filename}.webp`,import.meta.url).href;
}
export const cardBackUrl=new URL('./assets/cards/back.webp',import.meta.url).href;
const suitTokens=[
 new URL('./assets/collage/wands.png',import.meta.url).href,
 new URL('./assets/collage/cups.png',import.meta.url).href,
 new URL('./assets/collage/swords.png',import.meta.url).href,
 new URL('./assets/collage/pentacles.png',import.meta.url).href,
];
export function cardTokenUrl(index) {
 if(!Number.isInteger(index)||index<0||index>77)throw new RangeError('Unknown card');
 if(index>=22)return suitTokens[Math.floor((index-22)/14)];
 const number=String(index).padStart(2,'0');
 return new URL(`./assets/collage/major-${number}.png`,import.meta.url).href;
}
