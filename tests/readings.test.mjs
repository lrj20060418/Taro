import test from 'node:test';
import assert from 'node:assert/strict';
import {readingCopy,readingFor} from '../src/readings.mjs';

test('每张牌的正位与逆位都有独立解读',()=>{
 assert.equal(readingCopy.length,78);
 const all=[];
 readingCopy.forEach((copy,index)=>{
  assert.ok(copy.u&&copy.r,`card ${index} missing copy`);
  assert.notEqual(copy.u,copy.r,`card ${index} upright/reversed duplicate`);
  all.push(copy.u,copy.r);
  assert.equal(readingFor(index,false),copy.u);
  assert.equal(readingFor(index,true),copy.r);
 });
 assert.equal(new Set(all).size,156);
});
