import test from 'node:test';
import assert from 'node:assert/strict';
import {drawCards} from '../src/draw.mjs';
import {writerDeck,suits,cardSvg} from '../src/writers.mjs';
test('完整作家牌组和四花色映射',()=>{
 assert.equal(writerDeck.length,78);
 assert.equal(new Set(writerDeck.map(c=>c.title)).size,78);
 for(const [j,suit] of suits.entries())assert.equal(writerDeck.filter(c=>c.suit===suit).length,j===0?22:14);
 for(const c of writerDeck){assert.ok(c.author&&c.quote&&c.keywords);assert.ok(cardSvg(c.index).includes(c.author));}
 assert.equal(writerDeck[77].author,'小仲马');
 assert.equal(writerDeck.find(c=>c.title==='宝剑9').author,'王小波');
 assert.equal(writerDeck[22].title,'权杖A');
});
test('抽牌范围、去重及逆位开关',()=>{
 const seen=new Set();
 for(let i=0;i<2000;i++){
 const cards=drawCards(3,false);assert.equal(new Set(cards.map(c=>c.index)).size,3);
 assert.ok(cards.every(c=>c.index>=0&&c.index<78&&!c.reversed));
 cards.forEach(c=>seen.add(c.index));
 }
 assert.equal(seen.size,78);
 assert.equal(drawCards(1).length,1);assert.throws(()=>drawCards(4));
});

