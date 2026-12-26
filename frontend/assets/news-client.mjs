/** Public browser reader gateway; Guardian API key is never sent to this client. */
export function createNewsRepository(config, fetcher=fetch) {
  const endpoint=String(config.newsApiUrl||'').trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\/[a-z0-9-]+$/i.test(endpoint))
    throw new Error('뉴스 API 서버 주소가 아직 설정되지 않았습니다.');
  const publicKey=String(config.publishableKey||'').trim();
  async function call(payload) {
    let r;
    try {r=await fetcher(endpoint, {method:'POST',headers:{'Content-Type':'application/json',...(publicKey?{apikey:publicKey}:{})},body:JSON.stringify(payload),cache:'no-store'});}
    catch {throw new Error('뉴스 API 연결에 실패했습니다. 서버 배포 상태를 확인해 주세요.');}
    let data={};try{data=await r.json()}catch{}
    if(!r.ok)throw new Error(data.error||`뉴스 API 오류 (${r.status})`);
    return data;
  }
  return {list:(day,pinnedIds=[])=>call({action:'list',day,pinnedIds}),article:(id)=>call({action:'article',id})};
}

export async function lookupDictionaryWord(word, fetcher=fetch) {
  const {normalizeSelectedWord,lemmaCandidates,flattenDictionaryEntries}=await import('./news.mjs');
  const clean=normalizeSelectedWord(word);
  if(!clean)throw new Error('한 개의 영어 단어를 선택해 주세요.');
  for(const lemma of lemmaCandidates(clean)){
    const u=`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lemma)}`;
    let r;try{r=await fetcher(u,{cache:'no-store'});}catch{throw new Error('사전 서비스에 연결할 수 없습니다.');}
    if(r.status===404)continue;
    if(!r.ok)throw new Error(`사전 API 오류 (${r.status})`);
    const entries=flattenDictionaryEntries(await r.json());
    if(entries.length)return {word:lemma,entries};
  }
  return {word:clean,entries:[]};
}
