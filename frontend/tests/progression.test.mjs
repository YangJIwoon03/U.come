import assert from 'node:assert/strict';
import test from 'node:test';
import {
 createProfile,ensureAssignment,dueReviews,sessionProgress,advanceIfComplete,
 reviewKey,addUnique
} from '../assets/core.mjs';

test('3/7/20/50 session reviews and 5-new gate through session 51',()=>{
 const candidates=Array.from({length:300},(_,i)=>({
   id:'s'+i,patternKey:'p'+i,text:'sentence '+i,ko:'translation',
   difficulty:25+(i%55),practicality:52+(i%35),cefr:i%3?'B1':'B2'
 }));
 const profile=createProfile('review stress');
 const allAssignments=new Set();
 for(let session=1;session<=51;session++){
   assert.equal(profile.currentSession,session);
   ensureAssignment(profile,candidates);
   const ids=profile.assignments[String(session)];
   assert.equal(ids.length,5);
   for(const id of ids){assert.ok(!allAssignments.has(id));allAssignments.add(id)}
   const due=dueReviews(profile);
   for(const offset of [3,7,20,50]){
      const group=due.find(r=>r.offset===offset);
      assert.equal(group.ids.length,session-offset>=1?5:0);
   }
   const before=sessionProgress(profile);
   assert.equal(before.reviewTotal,[3,7,20,50].filter(n=>session>n).length*5);
   for(const id of ids)addUnique(profile.completedSentenceIds,id);
   // Must not advance until all due reviews completed.
   if(before.reviewTotal)assert.equal(advanceIfComplete(profile,candidates),false);
   for(const group of due)for(const id of group.ids)
      addUnique(profile.reviewedKeys,reviewKey(session,group.offset,id));
   assert.equal(advanceIfComplete(profile,candidates),true);
 }
 assert.equal(profile.currentSession,52);
 assert.equal(allAssignments.size,255);
});
