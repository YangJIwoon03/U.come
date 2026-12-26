/** English Pattern Lab — framework-independent learning rules.
 * UI and storage are deliberately independent of sentence text and order.
 */
export const OFFSETS = [3, 7, 20, 50];
// v1.4: slightly greater weight on practicality; ID/assignment logic unchanged.
export const RECOMMENDATION_WEIGHTS = Object.freeze({ difficultyDistance: 1.25, practicality: 0.38 });
export const normalizeName = name => String(name || '').trim().replace(/\s+/g,' ').toLocaleLowerCase();
export const validName = name => String(name || '').trim().length >= 1 && String(name || '').trim().length <= 60;
export const reviewKey = (session, offset, sentenceId) => `${session}|${offset}|${sentenceId}`;
export const createProfile = (name) => ({
  id: `local_${Date.now()}_${Math.random().toString(36).slice(2,10)}`,
  displayName: name.trim().replace(/\s+/g,' '),
  createdAt: new Date().toISOString(), currentSession: 1,
  assignments: {}, completedSentenceIds: [], reviewedKeys: [],
  starredSentenceIds: [], starredCollocationPhrases: []
});
export const byId = sentences => new Map(sentences.map(s=>[s.id,s]));
export const validateSentences = sentences => {
  if(!Array.isArray(sentences)) throw new Error('문장 배열을 찾을 수 없습니다.');
  const ids = new Set(), patterns = new Set();
  for(const s of sentences){
    if(!s || typeof s.id!=='string'||typeof s.patternKey!=='string'||typeof s.text!=='string'||typeof s.ko!=='string') throw new Error('문장 데이터의 필수 필드가 누락되었습니다.');
    if(ids.has(s.id)||patterns.has(s.patternKey)) throw new Error(`중복 ID 또는 패턴: ${s.id}`);
    if(!Number.isFinite(s.difficulty)||!Number.isFinite(s.practicality)) throw new Error(`점수 오류: ${s.id}`);
    ids.add(s.id); patterns.add(s.patternKey);
  }
  return true;
};
export function recommendSentences(sentences, profile, sessionNum, count=5){
  const assigned = new Set(Object.values(profile.assignments).flat());
  const learned = new Set(profile.completedSentenceIds);
  const target = Math.min(76, 37 + (sessionNum - 1) * 1.75);
  // Start near B1 target; favor reusable expressions, never claim corpus-derived probability.
  return sentences.filter(s=>!assigned.has(s.id)&&!learned.has(s.id))
    .sort((a,b)=>{
      const score = s => Math.abs(s.difficulty-target)*RECOMMENDATION_WEIGHTS.difficultyDistance - s.practicality*RECOMMENDATION_WEIGHTS.practicality + (s.cefr==='B1'?0:sessionNum < 16 ? 15 : 0);
      return score(a)-score(b) || a.id.localeCompare(b.id);
    }).slice(0,count).map(s=>s.id);
}
export function ensureAssignment(profile, sentences) {
  const key = String(profile.currentSession);
  if(!profile.assignments[key]) {
    const candidate = recommendSentences(sentences,profile,profile.currentSession);
    if(candidate.length===5) profile.assignments[key]=candidate;
  }
  return profile;
}
export function dueReviews(profile, session=profile.currentSession) {
  return OFFSETS.map(offset=>({
    offset, sourceSession: session-offset,
    ids: (session-offset < 1 ? [] : profile.assignments[String(session-offset)] || [])
  }));
}
export function sessionProgress(profile){
  const ids=profile.assignments[String(profile.currentSession)]||[];
  const completed = new Set(profile.completedSentenceIds);
  const reviewed = new Set(profile.reviewedKeys);
  const due = dueReviews(profile).flatMap(r=>r.ids.map(id=>reviewKey(profile.currentSession,r.offset,id)));
  return {newDone:ids.filter(id=>completed.has(id)).length,newTotal:ids.length,
    reviewDone:due.filter(key=>reviewed.has(key)).length,reviewTotal:due.length};
}
export function advanceIfComplete(profile,sentences){
  const x=sessionProgress(profile);
  if(x.newTotal!==5||x.newDone!==5||x.reviewDone!==x.reviewTotal) return false;
  profile.currentSession += 1;
  ensureAssignment(profile,sentences);
  return true;
}
export function addUnique(array,item){if(!array.includes(item))array.push(item);return array;}
export function toggle(array,item){const i=array.indexOf(item);i>=0?array.splice(i,1):array.push(item);return array;}
export function buildYouglishUrl(query) {
  return 'https://youglish.com/pronounce/'+encodeURIComponent(query).replace(/%20/g,'%20')+'/english';
}
