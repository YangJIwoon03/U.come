/** Guardian Open Platform gateway for English Pattern Lab.
 * Guardian API key is server-side only. Non-commercial, registered-site use only.
 * This handler does not scrape, mine, extract linguistic patterns, run AI or
 * persist Guardian content. Full-text publishing is disabled by default and
 * must be enabled only after checking applicable publication permissions.
 */
const cors = {
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Access-Control-Allow-Headers':'content-type,apikey,authorization,x-client-info',
  'Cache-Control':'private, no-store, max-age=0',
  'X-Content-Type-Options':'nosniff'
};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json; charset=utf-8'}});
const SITE='https://content.guardianapis.com';
const apiKey=Deno.env.get('GUARDIAN_API_KEY')||'';
const fullTextApproved=Deno.env.get('GUARDIAN_FULLTEXT_APPROVED')==='true';
const contextualAnalysisApproved=Deno.env.get('GUARDIAN_CONTEXT_ANALYSIS_APPROVED')==='true';
const safeId=(id:unknown)=>typeof id==='string'&&id.length<=220&&/^[a-z0-9][a-z0-9\-_/]*$/i.test(id)&&!id.includes('..');
const validDay=(value:unknown)=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value+'T00:00:00Z'));
const dayInfo=(now=new Date())=>{
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
  const day=`${parts.year}-${parts.month}-${parts.day}`;
  const previousDay=new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const cutoffMs=Date.parse(day+'T00:00:00+09:00');
  return {day,previousDay,cutoffMs};
};
const sleep=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
async function guardian(path:string,params:Record<string,string>){
  const url=new URL(path,SITE);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
  url.searchParams.set('api-key',apiKey);
  const response=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{Accept:'application/json'},cache:'no-store'});
  if(!response.ok)throw new Error(`Guardian upstream HTTP ${response.status}`);
  const data=await response.json();
  if(data?.response?.status!=='ok')throw new Error('Guardian upstream error');
  return data.response;
}
const toPublic=(a:any)=>({
  id:a.id,webTitle:a.webTitle,webUrl:a.webUrl,webPublicationDate:a.webPublicationDate,
  sectionName:a.sectionName,byline:a.fields?.byline||'',type:a.type
});
const cached=new Map<string,{at:number;data:unknown}>();
async function list(day:string){
  const info=dayInfo();
  if(day!==info.day)return reply({error:'오늘 방문한 날짜의 목록만 요청할 수 있습니다.'},400);
  const fromCache=cached.get(day);
  if(fromCache&&Date.now()-fromCache.at<300000)return reply(fromCache.data);
  const found:any[]=[];const ids=new Set<string>();
  // Guardian uses UTC calendar date filters; also check the exact KST cutoff.
  // A page may contain stories published after the Korean midnight cutoff.
  for(let page=1;page<=4&&found.length<5;page++){
    if(page>1)await sleep(1100); // respect Guardian's 1 request/second developer limit
    const response=await guardian('/search',{
      'to-date':info.previousDay,'order-by':'newest','page-size':'50','page':String(page),
      'type':'article','show-fields':'byline'
    });
    for(const article of response.results||[]){
      const date=Date.parse(article.webPublicationDate);
      if(!Number.isFinite(date)||date>=info.cutoffMs||ids.has(article.id))continue;
      if(article.type!=='article')continue;
      ids.add(article.id);found.push(toPublic(article));
      if(found.length===5)break;
    }
    if(page>=(response.pages||0))break;
  }
  const data={day:info.day,asOf:info.previousDay,cutoffUtc:new Date(info.cutoffMs).toISOString(),items:found,fullTextApproved,contextualAnalysisApproved};
  cached.set(day,{at:Date.now(),data});
  return reply(data);
}
async function article(id:string){
  if(!safeId(id))return reply({error:'잘못된 기사 ID입니다.'},400);
  const response=await guardian('/'+id,{ 'show-fields':fullTextApproved?'body,byline,headline,standfirst':'byline,headline,standfirst'});
  const item=response.content;
  if(!item||!item.id)return reply({error:'기사를 찾을 수 없습니다.'},404);
  return reply({item:{...toPublic(item),standfirst:item.fields?.standfirst||'',
    bodyHtml:fullTextApproved?item.fields?.body||'':'',
    fullTextApproved,contextualAnalysisApproved},copyright:'© Guardian News & Media Limited',attributionUrl:'https://www.theguardian.com/open-platform/logos'});
}

Deno.serve(async(req)=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return reply({error:'POST only'},405);
  if(!apiKey)return reply({error:'서버에 GUARDIAN_API_KEY를 설정해야 합니다.'},503);
  let request:any;
  try{
    const body=await req.text();if(body.length>3000)return reply({error:'요청 크기 초과'},413);
    request=JSON.parse(body);
  }catch{return reply({error:'잘못된 요청 형식'},400)}
  try{
    if(request?.action==='list')return await list(request.day);
    if(request?.action==='article')return await article(request.id);
    return reply({error:'지원하지 않는 요청'},400);
  }catch(err){console.error('guardian-news error',err);return reply({error:'Guardian API 요청에 실패했습니다. 키와 사용량을 확인하세요.'},502)}
});
