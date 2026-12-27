/** Name-only study API. No paid AI and no browser secret key.
 * IMPORTANT: Names are public identifiers, NOT authentication. This is an
 * intentionally low-trust personal prototype. Never send a secret key to JS.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'apikey, authorization, x-client-info, content-type',
  'Cache-Control': 'no-store',
};
const reply = (body, status=200) => new Response(JSON.stringify(body), {
  status, headers: {...cors, 'Content-Type':'application/json; charset=utf-8'}
});
const cleanName = s => String(s ?? '').trim().replace(/\s+/g,' ');
const norm = s => cleanName(s).toLowerCase();
const validName = s => cleanName(s).length >= 1 && cleanName(s).length <= 60;
const okProfile = p => p && typeof p==='object' && !Array.isArray(p)
  && Number.isInteger(p.currentSession) && p.currentSession >= 1
  && p.assignments && typeof p.assignments==='object' && !Array.isArray(p.assignments)
  && ['completedSentenceIds','reviewedKeys','starredSentenceIds','starredCollocationPhrases'].every(x=>Array.isArray(p[x]));
const resolve = async (admin, name) => {
  const {data,error}=await admin.from('app_users').select('id,display_name')
    .eq('normalized_name',norm(name)).maybeSingle();
  if(error) throw error;
  return data;
};
const selectMany = async (admin,table,columns,column,ids) => {
  if (!ids.length) return [];
  const {data,error}=await admin.from(table).select(columns).in(column,[...new Set(ids)]);
  if(error) throw error;
  return data || [];
};

Deno.serve(async req => {
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST') return reply({error:'POST only'},405);
  if(Number(req.headers.get('content-length')||0)>2_000_000)return reply({error:'요청 크기 초과'},413);
  const url=Deno.env.get('SUPABASE_URL');
  // Supabase may inject legacy service_role or the newer named server secrets.
  let namedSecret = '';
  try { namedSecret = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || ''; } catch {}
  // Projects created with current API keys must use the named server key.
  // The legacy service_role JWT can be unavailable or disabled in new projects.
  const secret = namedSecret || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if(!url||!secret) return reply({error:'서버 Supabase 설정이 없습니다.'},500);
  const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const dbPing = async () => {
    const {error}=await admin.from('collocation_phrases').select('id',{head:true,count:'exact'}).limit(1);
    if(error) throw error;
  };
  let payload;
  try { const raw=await req.text();if(raw.length>2_000_000)return reply({error:'요청 크기 초과'},413);payload=JSON.parse(raw); }
  catch {return reply({error:'잘못된 요청 데이터'},400)}
  try {
    const action=payload?.action;
    if(action==='register') {
      if(!validName(payload.name))return reply({error:'이름은 1~60자여야 합니다.'},400);
      const {data,error}=await admin.rpc('epl_register_user',{p_display_name:cleanName(payload.name)});
      if(error) {
        if(error.code==='23505')return reply({error:'이미 등록된 이름입니다. 기존 사용자로 접속하세요.'},409);
        throw error;
      }
      const row=data?.[0];
      return reply({profile:row.profile,revision:Number(row.revision)});
    }
    if(action==='login') {
      if(!validName(payload.name))return reply({error:'올바른 이름을 입력하세요.'},400);
      const user=await resolve(admin,payload.name);
      if(!user)return reply({error:'등록된 이름을 찾을 수 없습니다.'},404);
      const {data,error}=await admin.from('user_snapshots').select('profile,revision')
        .eq('user_id',user.id).single();
      if(error)throw error;
      return reply({profile:data.profile,revision:Number(data.revision)});
    }
    if(action==='save') {
      if(!validName(payload.name)||!okProfile(payload.profile)
          ||!Number.isSafeInteger(payload.revision)||payload.revision<1)
        return reply({error:'저장 요청 형식이 잘못되었습니다.'},400);
      const user=await resolve(admin,payload.name);
      if(!user||user.id!==payload.profile.id)return reply({error:'사용자 정보가 일치하지 않습니다.'},404);
      const {data,error}=await admin.rpc('epl_save_profile',{
        p_user_id:user.id,p_expected_revision:payload.revision,p_profile:payload.profile
      });
      if(error){
        if(error.code==='40001'||error.message?.includes('revision_conflict'))
          return reply({error:'다른 기기에서 데이터가 변경되었습니다. 기록을 덮어쓰지 않았습니다.',code:'conflict'},409);
        throw error;
      }
      return reply({revision:Number(data?.[0]?.revision)});
    }
    if(action==='collocation') {
      const phrase=String(payload.phrase||'').trim().toLowerCase();
      if(!phrase||phrase.length>120)return reply({error:'검색어를 입력하세요.'},400);
      const {data:source,error:se}=await admin.from('collocation_phrases')
        .select('id,phrase').eq('phrase',phrase).maybeSingle();
      if(se)throw se;
      if(!source)return reply({phrase,connections:[],definition:null});
      const {data:edges,error:ee}=await admin.from('collocation_connections')
        .select('direction,editorial_priority,source_phrase_id,result_phrase_id,added_word_id,raw_frequency,logdice,corpus_name,data_status,relation_type')
        .eq('source_phrase_id',source.id).order('editorial_priority',{ascending:true,nullsFirst:false}).order('logdice',{ascending:false,nullsFirst:false}).order('raw_frequency',{ascending:false,nullsFirst:false}).limit(500);
      if(ee)throw ee;
      const targets=await selectMany(admin,'collocation_phrases','id,phrase','id',(edges||[]).map(e=>e.result_phrase_id));
      const words=await selectMany(admin,'collocation_words','id,lemma','id',(edges||[]).map(e=>e.added_word_id));
      const targetMap=new Map(targets.map(x=>[x.id,x.phrase]));
      const wordMap=new Map(words.map(x=>[x.id,x.lemma]));
      const {data:d,error:de}=await admin.from('collocation_definitions')
        .select('definition_en,meaning_ko,difficulty,practicality').eq('phrase_id',source.id).maybeSingle();
      if(de)throw de;
      const {data:ex,error:xe}=await admin.from('collocation_examples')
        .select('sentence_en,translation_ko,source_note').eq('phrase_id',source.id).order('id',{ascending:true}).limit(10);
      if(xe)throw xe;
      return reply({phrase,connections:(edges||[]).map(e=>({
        from:phrase,word:wordMap.get(e.added_word_id)||'',to:targetMap.get(e.result_phrase_id)||'',
        direction:e.direction,priority:e.editorial_priority,rawFrequency:e.raw_frequency,logDice:e.logdice,corpus:e.corpus_name,dataStatus:e.data_status,relationType:e.relation_type
      })),examples:(ex||[]).map(x=>[x.sentence_en,x.translation_ko,x.source_note]),
      definition:d?{phrase,en:d.definition_en,ko:d.meaning_ko,
        difficulty:d.difficulty,practicality:d.practicality,examples:(ex||[]).map(x=>[x.sentence_en,x.translation_ko,x.source_note])}:null});
    }
    if(action==='health'){await dbPing();return reply({ok:true,service:'study-api-v1.6',database:'connected'});}
    return reply({error:'지원하지 않는 요청'},400);
  } catch(err){
    // Diagnostics without user names, input payloads, API keys or profile data.
    const code=typeof err?.code==='string'?err.code:'unknown';
    const status=typeof err?.status==='number'?err.status:undefined;
    console.error('study-api request failure', {code,status,action:typeof payload?.action==='string'?payload.action:'unknown'});
    return reply({error:'서버 요청 처리에 실패했습니다. SQL과 Edge Function 설정을 확인하세요.',code:'server_error'},500);
  }
});
