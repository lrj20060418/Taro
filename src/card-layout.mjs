export const majorNames = ['The Fool','The Magician','The High Priestess','The Empress','The Emperor','The Hierophant','The Lovers','The Chariot','Strength','The Hermit','Wheel of Fortune','Justice','The Hanged Man','Death','Temperance','The Devil','The Tower','The Star','The Moon','The Sun','Judgement','The World'];
export const suitNames = {'权杖':'Wands','圣杯':'Cups','宝剑':'Swords','星币':'Pentacles'};
const ranks = {'A':'ACE','2':'TWO','3':'THREE','4':'FOUR','5':'FIVE','6':'SIX','7':'SEVEN','8':'EIGHT','9':'NINE','10':'TEN','侍从':'PAGE','骑士':'KNIGHT','王后':'QUEEN','国王':'KING'};
export function cardLayout(card) {
  const major = card.index < 22;
  return {
    heading: major ? card.num : ranks[card.num],
    title: major ? card.title : '',
    footer: major ? majorNames[card.index] : 'OF ' + suitNames[card.suit].toUpperCase(),
    token: major ? `major-${String(card.index).padStart(2,'0')}` : suitNames[card.suit].toLowerCase(),
    extraRays: card.index !== 19,
    quote: card.quote,
    author: card.author,
  };
}

// The token's entire bounding rectangle fits inside the halo's empty circle.
export function tokenSize(width, height, sun = false) {
  const scale = sun ? 140 / Math.max(width, height) : Math.min(70/width, 70/height, 76/Math.hypot(width,height));
  return [width*scale,height*scale];
}

export function wrapQuote(value, maxChars=14) {
  const chars=Array.from(value), count=Math.ceil(chars.length/maxChars), target=chars.length/count;
  const closing='，。！？；：、）】》”……', memo=new Map();
  function solve(start,remaining) {
    if(!remaining)return start===chars.length?[0,[]]:[Infinity,[]];
    const key=start+':'+remaining;if(memo.has(key))return memo.get(key);
    let best=[Infinity,[]];
    for(let end=start+1;end<=Math.min(chars.length,start+maxChars+1);end++){
      if(end<chars.length&&closing.includes(chars[end]))continue;
      const length=end-start;if(remaining>1&&length<4)continue;
      const [restScore,rest]=solve(end,remaining-1);
      const score=restScore+(length-target)**2+((closing+' /').includes(chars[end-1])?0:6)+(length<4&&count>1?100:0);
      if(score<best[0])best=[score,[chars.slice(start,end).join(''),...rest]];
    }
    memo.set(key,best);return best;
  }
  return solve(0,count)[1];
}
