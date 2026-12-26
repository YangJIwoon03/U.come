import test from 'node:test';
import assert from 'node:assert/strict';
import {seoulPublicationWindow,eligibleArticles,fixedDailyIds,normalizeSelectedWord,lemmaCandidates,flattenDictionaryEntries,rankSenses,createNewsWordNote} from '../assets/news.mjs';
import {createNewsRepository,lookupDictionaryWord} from '../assets/news-client.mjs';

test('KST yesterday cutoff is exact and independent of server timezone',()=>{
  const x=seoulPublicationWindow(new Date('2026-12-26T12:10:00Z'));
  assert.deepEqual(x,{day:'2026-12-26',previousDay:'2026-12-25',cutoffUtc:'2026-12-25T15:00:00.000Z'});
  assert.equal(seoulPublicationWindow(new Date('2026-12-25T15:00:00Z')).day,'2026-12-26');
});
test('never select items posted after Korean previous-day cutoff, no duplicates',()=>{
  const items=[
    {id:'a',webUrl:'https://www.theguardian.com/a',webPublicationDate:'2026-12-25T14:00:00Z'},
    {id:'b',webUrl:'https://www.theguardian.com/b',webPublicationDate:'2026-12-25T18:00:00Z'},
    {id:'a',webUrl:'https://www.theguardian.com/a',webPublicationDate:'2026-12-25T13:00:00Z'},
    {id:'c',webUrl:'https://www.theguardian.com/c',webPublicationDate:'2026-12-25T08:00:00Z'}];
  assert.deepEqual(eligibleArticles(items,'2026-12-25T15:00:00Z').map(a=>a.id),['a','c']);
});
test('frozen selection is never substituted with newer stories on refresh',()=>{
  const base=[1,2,3,4,5].map(i=>({id:'story'+i,webUrl:'https://www.theguardian.com/a',webPublicationDate:`2026-12-25T${String(14-i).padStart(2,'0')}:00:00Z`}));
  assert.deepEqual(fixedDailyIds(base.slice(0,2).map(a=>a.id),[...base,{id:'new',webUrl:base[0].webUrl,webPublicationDate:'2026-12-25T14:30:00Z'}],'2026-12-25T15:00:00Z').map(x=>x.id),['story1','story2']);
});
test('single word selection only and conservative English inflection candidates',()=>{
  assert.equal(normalizeSelectedWord('“Agreement,”'),'agreement');
  assert.equal(normalizeSelectedWord('take responsibility'),'');
  assert.deepEqual(lemmaCandidates('making').slice(0,2),['making','mak']);
  assert.ok(lemmaCandidates('making').includes('make'));
});
test('dictionary senses rank by gloss context without an AI call',()=>{
  const entries=[{word:'bank',meanings:[{partOfSpeech:'noun',definitions:[
    {definition:'The land beside a river or lake.'},
    {definition:'A financial institution for depositing money.'}
  ]}]}];
  const senses=flattenDictionaryEntries(entries);
  assert.match(rankSenses(senses,'I deposited money at a bank.')[0].definition,/financial/);
  assert.match(rankSenses(senses,'We walked along the river bank.')[0].definition,/river/);
});
test('saving a note never saves a Guardian article excerpt',()=>{
  const sense={word:'agreement',partOfSpeech:'noun',definition:'A mutual decision.',example:'This would be full source text'};
  const note=createNewsWordNote(sense,'https://www.theguardian.com/world/2026/dec/25/x','2026-12-26');
  assert.equal(note.word,'agreement');assert.equal(note.example,'');
  assert.ok(note.articleUrl.startsWith('https://www.theguardian.com/'));
  assert.equal(JSON.stringify(note).includes('full source text'),false);
});
test('Guardian gateway receives only public URL, day and optional pinned IDs',async()=>{
  let request;
  const client=createNewsRepository({newsApiUrl:'https://abc.supabase.co/functions/v1/guardian-news'},async (url,init)=>{request={url,init};return {ok:true,json:async()=>({items:[]})}});
  await client.list('2026-12-26',['a','b']);
  assert.equal(request.url,'https://abc.supabase.co/functions/v1/guardian-news');
  assert.deepEqual(JSON.parse(request.init.body),{action:'list',day:'2026-12-26',pinnedIds:['a','b']});
  assert.ok(!request.init.body.includes('GUARDIAN_API_KEY'));
});
test('dictionary API missing inflected word tries lemma form',async()=>{
  const calls=[];
  const out=await lookupDictionaryWord('making',async url=>{
    calls.push(url);
    if(url.endsWith('/make'))return {ok:true,status:200,json:async()=>[{word:'make',meanings:[{partOfSpeech:'verb',definitions:[{definition:'To create.'}]}]}]};
    return {ok:false,status:404};
  });
  assert.equal(out.word,'make');assert.ok(calls.length>1);
});
