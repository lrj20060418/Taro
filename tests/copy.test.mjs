import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {writerDeck,cardSvg} from '../src/writers.mjs';
test('78张牌与本次提供的文案逐项一致',()=>{
 const lines=fs.readFileSync(new URL('./writer-copy.txt',import.meta.url),'utf8').trim().split(/\r?\n/);
 assert.equal(lines.length,78);
 lines.forEach((line,i)=>{
 const [title,keywords,author,quote]=line.split('|'),c=writerDeck[i];
 assert.deepEqual([c.title,c.keywords,c.author,c.quote],[title,keywords,author,quote]);
 assert.equal(c.note,'');
 assert.ok(cardSvg(i).includes(author));
 });
});
