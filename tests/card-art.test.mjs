import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {writerDeck} from '../src/writers.mjs';
import {cardLayout,wrapQuote} from '../src/card-layout.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('../src/assets/cards/manifest.json',import.meta.url),'utf8'));
test('each rendered face preserves current text and fits its token inside the halo',()=>{
 assert.equal(manifest.length,79);
 for(const c of writerDeck){
  const recorded=manifest[c.index],layout=cardLayout(c);
  assert.equal(recorded.author,c.author);
  assert.equal(recorded.quote,c.quote);
  assert.equal(recorded.lines.join(''),c.quote);
  assert.deepEqual(recorded.lines,wrapQuote(c.quote));
  assert.equal(recorded.heading,layout.heading);
  assert.equal(recorded.footer,layout.footer);
  assert.equal(recorded.extraRays,c.index!==19);
  if(recorded.extraRays)assert.ok(Math.hypot(...recorded.tokenSize)<=76.001);
  const bytes=fs.readFileSync(new URL(`../src/assets/cards/${String(c.index).padStart(2,'0')}.webp`,import.meta.url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
});
test('minor ranks and suit captions are separated',()=>{
 assert.equal(cardLayout(writerDeck[23]).heading,'TWO');
 assert.equal(cardLayout(writerDeck[34]).heading,'QUEEN');
 assert.equal(cardLayout(writerDeck[35]).heading,'KING');
 for(const c of writerDeck.slice(22)){
  const layout=cardLayout(c);assert.equal(layout.title,'');
  assert.match(layout.footer,/^(ACE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|PAGE|KNIGHT|QUEEN|KING) OF (WANDS|CUPS|SWORDS|PENTACLES)$/);
  assert.match(layout.titleZh,/^(权杖|圣杯|宝剑|星币)(一|二|三|四|五|六|七|八|九|十|侍从|骑士|王后|国王)$/);
 }
});
