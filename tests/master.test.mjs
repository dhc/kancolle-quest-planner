import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
const read = name => JSON.parse(readFileSync(new URL(`../src/${name}.json`,import.meta.url),'utf8'));
const quests=read('quests'), maps=read('map_master'), report=read('master-update'), resets=read('yearly_reset_months');
const quest=id=>quests.find(q=>q.id===id);
test('wiki inventory is complete, uniquely identified, and traceable',()=>{
  assert.equal(new Set(quests.map(q=>q.id)).size,quests.length);
  assert.equal(quests.filter(q=>!q.hidden).length,report.active_count);
  assert.equal(quests.filter(q=>q.hidden).length,report.archived_count);
  for(const q of quests){assert.ok(q.title&&q.text_plain&&q.source_url);assert.equal(q.checked_at,report.checked_at);assert.ok(q.maps.every(id=>maps.some(m=>m.map_id===id)));assert.doesNotMatch(q.text_plain,/&(?:color|br|aname)\(|\[\[/);}
});
test('new permanent missions and 5-6 are available',()=>{
  assert.equal(maps.find(m=>m.map_id==='5-6').area_name,'ラバウル方面海域');
  assert.deepEqual(quest('B216').maps,['5-4','5-5','5-6']);
  assert.deepEqual(quest('B218').maps,['5-1','5-3','5-4','5-6']);
  assert.deepEqual(quest('B217').maps,['1-3','2-4','4-5']);
});
test('explicit map objectives exclude substring and negative mentions',()=>{
  assert.deepEqual(quest('B13').maps,['2-2']);
  assert.deepEqual(quest('B209').maps,['1-6','2-2','2-3','2-4']);
  assert.deepEqual(quest('B215').maps,['2-3','2-5','4-5','5-5','6-3']);
  assert.deepEqual(quest('Bd7').maps,['2-1','2-2','2-3','2-4','2-5']);
  assert.deepEqual(quest('Bw1').maps,[]);
});
test('expired quests remain editable but are hidden, current limited quests remain active',()=>{
  for(const {id,ended_at} of report.archived){assert.equal(quest(id).hidden,true);assert.equal(quest(id).ended_at,ended_at);assert.ok(ended_at<=report.checked_at);}
  for(const id of ['2609B1','2609B2','2212B1','2611B1','2611B2','2611B3']){assert.equal(quest(id).is_limited,true);assert.ok(!quest(id).hidden);}
  assert.equal(resets['2609B1'],9);assert.equal(resets['2609B2'],8);
  for(const q of quests.filter(q=>q.cycle==='yearly'))assert.ok(resets[q.id]>=1&&resets[q.id]<=12);
});

test('permanent quests are not marked limited by references to expired prerequisites',()=>{
  for(const q of quests.filter(q=>/^B\d+$/.test(q.id))){assert.equal(q.is_limited,false);assert.equal(q.cycle,'normal');}
});
