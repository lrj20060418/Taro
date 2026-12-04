import {getCard} from './writers.mjs';
import {cardLayout} from './card-layout.mjs';
import {cardMeaning} from './meanings.mjs';

export function cardTitle(index){const card=getCard(index);return index<22?card.title:cardLayout(card).titleZh;}
const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV'];
export function minorNumeral(index){return index>=22&&index<78?roman[(index-22)%14]:'';}
export function readingCaption(card,position){
 const m=cardMeaning(card.index);
 const meaning=card.reversed?m.reversed:m.upright;
 return [position,cardTitle(card.index),getCard(card.index).author,meaning];
}
export const posterFooter=['箴言与塔罗一同给予你启示','本小工具仅供娱乐与自我探索'];
