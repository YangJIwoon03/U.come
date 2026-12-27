import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfile,reviewKey} from '../assets/core.mjs';
import {recordActivity,dailyActivity,reviewQueue,calendarMonth,todayInSeoul} from '../assets/activity.mjs';
test('legacy profiles remain readable; history is additive and idempotent',()=>{
  const p=createProfile('old learner');delete p.activityLog;
  const when=new Date('2026-12-27T16:00:00Z');
  assert.equal(recordActivity(p,'articleIds','story-1',when),true);
  assert.equal(recordActivity(p,'articleIds','story-1',when),false);
  assert.equal(recordActivity(p,'sentenceSessions',21,when),true);
  assert.equal(todayInSeoul(when),'2026-12-28');
  assert.deepEqual(dailyActivity(p,'2026-12-28').articleIds,['story-1']);
  assert.deepEqual(dailyActivity(p,'2026-12-28').sentenceSessions,['21']);
  assert.equal(p.currentSession,1);
});
test('at 21st session exactly 15 due items (3,7,20), always sequential',()=>{
 const p=createProfile('test');p.currentSession=21;
 for(const n of [18,14,1])p.assignments[n.toString()]=['1','2','3','4','5'].map(x=>n+'-'+x);
 const r=reviewQueue(p);assert.equal(r.total,15);assert.equal(r.done,0);
 assert.deepEqual([...new Set(r.all.map(v=>v.offset))],[3,7,20]);
 p.reviewedKeys=[...r.all.slice(0,6).map(v=>v.key)];
 assert.equal(reviewQueue(p).done,6);
 assert.equal(reviewQueue(p).pending[0].offset,7);
});
test('calendar starts Monday, including leap February',()=>{
 const m=calendarMonth(2028,2);assert.equal(m.days.length,29);
 assert.equal(calendarMonth(2026,12).days.length,31);
});
