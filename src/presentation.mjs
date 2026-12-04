import {getCard} from './writers.mjs';
import {cardMeaning} from './meanings.mjs';

export function cardTitle(index){return getCard(index).title.replace(/A$/, '一');}
const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV'];
export function minorNumeral(index){return index>=22&&index<78?roman[(index-22)%14]:'';}
export function readingCaption(card,position){
 const meaning=cardMeaning(card.index)[card.reversed?'reversed':'upright'];
 return [position,cardTitle(card.index),getCard(card.index).author,`${card.reversed?'逆位':'正位'} / ${meaning}`];
}
export const posterFooter=['箴言与塔罗一同给予你启示','本小工具仅供娱乐与自我探索'];
