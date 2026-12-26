import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createProfile,ensureAssignment,advanceIfComplete,sessionProgress,dueReviews,reviewKey,validateSentences,recommendSentences,normalizeName,addUnique,RECOMMENDATION_WEIGHTS } from '../assets/core.mjs';
const base = new URL('../data/sentences/',import.meta.url);
const manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',base)));
const sentences=manifest.shards.flatMap(s=>JSON.parse(fs.readFileSync(new URL(s.path.replace('/data/sentences/',''),base))).sentences);
assert.ok(sentences.length>=100); assert.equal(validateSentences(sentences),true);
assert.equal(RECOMMENDATION_WEIGHTS.difficultyDistance,1.25);
assert.equal(RECOMMENDATION_WEIGHTS.practicality,0.38);
assert.equal(sentences.find(s=>s.patternKey==='be_able_to').practicality,76);
assert.equal(sentences.find(s=>s.patternKey==='from_what_i_understand').difficulty,46);
const user=createProfile(' Test '); assert.equal(normalizeName(' TEST  '),'test');
ensureAssignment(user,sentences); assert.equal(user.assignments['1'].length,5);
const first=[...user.assignments['1']];
// Reordering or updating sentence bodies preserves a frozen session.
ensureAssignment(user,sentences.map(s=>({...s,text:s.text+'!'})).reverse());
assert.deepEqual(user.assignments['1'],first);
for (const id of first) addUnique(user.completedSentenceIds,id);
assert.equal(advanceIfComplete(user,sentences),true);
assert.equal(user.currentSession,2);
assert.equal(new Set(user.assignments['2'].filter(id=>first.includes(id))).size,0);
for(let session=2;session<5;session++){
  for(const id of user.assignments[String(session)]) addUnique(user.completedSentenceIds,id);
  for(const due of dueReviews(user)) for(const id of due.ids) addUnique(user.reviewedKeys,reviewKey(user.currentSession,due.offset,id));
  assert.equal(advanceIfComplete(user,sentences),true);
}
assert.equal(user.currentSession,5);
assert.equal(dueReviews(user)[0].sourceSession,2);
assert.equal(dueReviews(user)[0].ids.length,5);
const pending=sessionProgress(user);
assert.equal(pending.reviewTotal,5);
for(const id of user.assignments['5']) addUnique(user.completedSentenceIds,id);
assert.equal(advanceIfComplete(user,sentences),false);
for(const id of dueReviews(user)[0].ids)addUnique(user.reviewedKeys,reviewKey(5,3,id));
assert.equal(advanceIfComplete(user,sentences),true);
const added={...sentences[0],id:'sent_new_pattern_unique',patternKey:'new_pattern_unique',text:'Totally new sentence.',difficulty:39};
const recommended=recommendSentences([...sentences,added],user,user.currentSession,5);
assert.ok(!recommended.some(id=>user.completedSentenceIds.includes(id)));
console.log('PASS: 100 sentences, pattern validation, frozen assignments, review gate, unique recommendations, content edit resilience.');
