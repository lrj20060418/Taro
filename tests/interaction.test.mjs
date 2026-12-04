import test from 'node:test';
import assert from 'node:assert/strict';
import {shuffledDeck} from '../src/draw.mjs';
import {writerDeck} from '../src/writers.mjs';
import {cardMeaning} from '../src/meanings.mjs';
import {angularDelta,motionIntensity,shuffleSpeed} from '../src/motion.mjs';
import {cardTitle,minorNumeral,readingCaption,posterFooter} from '../src/presentation.mjs';

test('export has four separate lines with the actual orientation meaning',()=>{
 assert.deepEqual(readingCaption({index:17,reversed:false},'过去'),['过去','星星','圣埃克苏佩里','正位 / 希望，疗愈']);
 assert.equal(readingCaption({index:0,reversed:true},'现在')[3],'逆位 / 鲁莽，冲动');
 assert.equal(cardTitle(22),'权杖一');assert.equal(minorNumeral(22),'I');assert.equal(minorNumeral(35),'XIV');assert.equal(minorNumeral(21),'');
 assert.deepEqual(posterFooter,['箴言与塔罗一同给予你启示','本小工具仅供娱乐与自我探索']);
});
test('interactive deck exposes all 78 distinct cards and honors reversal setting',()=>{
 for(const allowReverse of [false,true]){
  const cards=shuffledDeck(allowReverse);
  assert.equal(cards.length,78);assert.equal(new Set(cards.map(c=>c.index)).size,78);
  assert.ok(cards.every(c=>c.index>=0&&c.index<78));
  if(!allowReverse)assert.ok(cards.every(c=>!c.reversed));
 }
});
test('all literary cards have separate concise upright and reversed meanings',()=>{
 for(const card of writerDeck){const m=cardMeaning(card.index);assert.ok(m.upright&&m.reversed);assert.notEqual(m.upright,m.reversed);}
 assert.deepEqual(cardMeaning(0),{upright:'出发，起始',reversed:'鲁莽，冲动'});
});
test('motion speed stays bounded and handles angular wraparound and stale events',()=>{
 assert.equal(angularDelta(1,359),2);
 assert.equal(motionIntensity(null,{beta:1,gamma:2},33),0);
 assert.equal(motionIntensity({beta:0,gamma:0},{beta:50,gamma:50},1000),0);
 assert.ok(motionIntensity({beta:0,gamma:0},{beta:15,gamma:10},33)>.9);
 assert.equal(shuffleSpeed(-10),1);assert.equal(shuffleSpeed(10),2.8);
});
