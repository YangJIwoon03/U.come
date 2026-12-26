/** Reader date selection, dictionary sense ranking and user-chosen vocabulary notes.
 * Pure utilities. No Guardian content is downloaded, retained or mined here.
 */
export const NEWS_TIME_ZONE = 'Asia/Seoul';
const STOP = new Set('a an the in on at as is are was were be being been to of for from with by or and but that this those these it i you he she they we our your their his her its do does did have has had not no about into up out after before during then than more less just can could would should will may might very an if so some any own also'.split(' '));

export function seoulPublicationWindow(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: NEWS_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
  const day = `${parts.year}-${parts.month}-${parts.day}`;
  const cutoff = new Date(`${day}T00:00:00+09:00`);
  const previousDay = new Date(Date.parse(day+'T00:00:00Z') - 86400000).toISOString().slice(0,10);
  return {day, previousDay, cutoffUtc: cutoff.toISOString()};
}

export function eligibleArticles(items, cutoffUtc, count=5) {
  const cutoff = Date.parse(cutoffUtc);
  if (!Number.isFinite(cutoff)) throw new Error('잘못된 뉴스 날짜입니다.');
  const seen = new Set();
  return (items || []).filter(a => {
    const time=Date.parse(a?.webPublicationDate);
    if (!a?.id || !a?.webUrl || !Number.isFinite(time) || time>=cutoff || seen.has(a.id)) return false;
    seen.add(a.id);
    return true;
  }).sort((a,b)=>Date.parse(b.webPublicationDate)-Date.parse(a.webPublicationDate) || a.id.localeCompare(b.id))
    .slice(0,count);
}

export function fixedDailyIds(previousIdList, incoming, cutoffUtc, max=5) {
  const safe = eligibleArticles(incoming,cutoffUtc,Number.MAX_SAFE_INTEGER);
  if (Array.isArray(previousIdList) && previousIdList.length) {
    const byId = new Map(safe.map(a=>[a.id,a]));
    const kept = previousIdList.filter(id=>typeof id==='string'&&byId.has(id)).slice(0,max).map(id=>byId.get(id));
    if(kept.length===previousIdList.length) return kept;
    // Preserve earlier selection even when a later API search no longer lists an id.
    // Caller may fetch a missing id separately; NEVER silently fill with a new story.
    return kept;
  }
  return safe.slice(0,max);
}

export function normalizeSelectedWord(input) {
  let word = String(input || '').trim().replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g,'');
  if (!/^[a-zA-Z]+(?:['’-][a-zA-Z]+)?$/.test(word) || word.length>48) return '';
  return word.toLowerCase().replaceAll('’',"'");
}

export function lemmaCandidates(word) {
  const w=normalizeSelectedWord(word);
  if(!w)return [];
  const out=new Set([w]);
  if(w.endsWith('ies')&&w.length>4)out.add(w.slice(0,-3)+'y');
  if(w.endsWith('ing')&&w.length>5) {
    const stem=w.slice(0,-3);out.add(stem);out.add(stem+'e');
    if(stem.length>2&&stem.at(-1)===stem.at(-2))out.add(stem.slice(0,-1));
  }
  if(w.endsWith('ed')&&w.length>4) {out.add(w.slice(0,-2));out.add(w.slice(0,-1));}
  if(w.endsWith('es')&&w.length>3)out.add(w.slice(0,-2));
  if(w.endsWith('s')&&w.length>3)out.add(w.slice(0,-1));
  return [...out].slice(0,7);
}

export function flattenDictionaryEntries(entries) {
  const defs=[];
  for (const entry of Array.isArray(entries)?entries:[]) {
    for (const meaning of entry.meanings || []) {
      for (const definition of meaning.definitions || []) {
        if (typeof definition.definition!=='string' || !definition.definition.trim()) continue;
        defs.push({
          word:String(entry.word||'').toLowerCase(),
          partOfSpeech:String(meaning.partOfSpeech||''),
          definition:definition.definition.trim(),
          example:String(definition.example||''),
          synonyms:(definition.synonyms||[]).filter(x=>typeof x==='string').slice(0,8),
          dictionaryUrl:`https://en.wiktionary.org/wiki/${encodeURIComponent(entry.word||'')}`
        });
      }
    }
  }
  return defs.slice(0,50);
}

export function rankSenses(senses, context, collocationPhrases=[]) {
  // Lesk-style gloss overlap. A transparent heuristic, not a statistical confidence.
  const words = new Set((String(context||'').toLowerCase().match(/[a-z]+/g)||[]).filter(w=>w.length>2&&!STOP.has(w)));
  const phrases = (collocationPhrases||[]).map(x=>String(x).toLowerCase());
  const ranked = (senses||[]).map((sense,index)=>{
    const gloss = [sense.definition,sense.example,...(sense.synonyms||[])].join(' ').toLowerCase();
    const tokens = new Set((gloss.match(/[a-z]+/g)||[]).filter(w=>w.length>2&&!STOP.has(w)));
    let overlap=0;for(const word of words)if(tokens.has(word))overlap++;
    const contextLower=String(context||'').toLowerCase();
    const collocationWords=phrases.filter(p=>p&&contextLower.includes(p))
      .flatMap(p=>(p.match(/[a-z]+/g)||[])).filter(w=>w.length>2&&!STOP.has(w));
    const collocationMatches=collocationWords.filter(w=>tokens.has(w)).length;
    const score=overlap*2+collocationMatches; // not a probability
    return {...sense,score,_index:index};
  });
  return ranked.sort((a,b)=>b.score-a.score||a._index-b._index);
}

export function createNewsWordNote(sense, articleUrl='', day='') {
  const word=normalizeSelectedWord(sense.word);
  if(!word)throw new Error('단어를 확인하세요.');
  const partOfSpeech=String(sense.partOfSpeech||'unknown').slice(0,40);
  const url=String(articleUrl||'');
  return {
    id:`${word}|${partOfSpeech}`,
    word,partOfSpeech,
    definition:String(sense.definition||'').slice(0,500),
    example:'', // Never store Guardian article sentences or contexts.
    articleUrl:url.startsWith('https://www.theguardian.com/')?url:'',
    savedDay:String(day||'').slice(0,10),
    dictionarySource:'Wiktionary via FreeDictionaryAPI.com',
    dictionaryUrl:String(sense.dictionaryUrl||`https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`)
  };
}
