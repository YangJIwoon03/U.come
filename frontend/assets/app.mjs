import {createNewsRepository,lookupDictionaryWord} from './news-client.mjs';
import {recordActivity,dailyActivity,reviewQueue,calendarMonth,todayInSeoul} from './activity.mjs';
import {buildGuardianArticleDocument} from './guardian-frame.mjs';
import {seoulPublicationWindow,fixedDailyIds,normalizeSelectedWord,rankSenses,createNewsWordNote} from './news.mjs';
import {createRemoteRepository} from './remote.mjs';
import {createSyncController} from './sync.mjs';
import {OFFSETS,normalizeName,validName,createProfile,validateSentences,ensureAssignment,dueReviews,reviewKey,sessionProgress,advanceIfComplete,addUnique,toggle,buildYouglishUrl} from './core.mjs';

// First iteration: self-contained offline-friendly FRONTEND PREVIEW.
// No Supabase project keys were supplied, so user profiles and progress are LOCAL ONLY.
const $ = (s, root=document) => root.querySelector(s);
const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const storeKey='epl_preview_profiles_v1', activeKey='epl_preview_current_v1', dirtyKey='epl_cloud_pending_v1';
const app=$('#app');
const ui={authBusy:false, syncStatus:'local', collocationLoading:false, collocationError:'', page:'dashboard',authMode:'register',selectedIndex:0,searchPhrase:'',reviewIndex:0,showModel:false,reviewDraft:'',menuOpen:false,error:'',notice:'',loaded:false,authTransition:false,calendarView:todayInSeoul().slice(0,7),calendarSelected:todayInSeoul()};
let cloud=null,cloudMode=false,syncController=null, sentences=[],sentenceMap=new Map(),collocations=null,profile=null,mediaRecorder=null,mediaStream=null,recordChunks=[],recordUrl=null,ygWidget=null,ygScriptLoaded=false,ygPlayCount=0,ygSequenceId=0;
let collocationExamples=[];
let collocationShowAll=false;

const news={service:null,window:null,articles:[],currentId:'',article:null,articleLoading:false,articleLoadedAt:0,readerScroll:0,loading:false,error:'',dictionaryLoading:false,dictError:'',word:'',senses:[],senseIndex:0,collocations:[],context:'',contextualApproved:false,fullTextApproved:false,fromSample:false};
const readerSample='The committee reached an agreement after several discussions. The group decided to postpone the meeting.';
const ensureNewsNotes=()=>{if(profile && !Array.isArray(profile.starredNewsWords))profile.starredNewsWords=[];};
const todayNewsIdsKey=day=>`epl_news_fixed_ids_${day}`;
function pruneOldNewsKeys(today){
  for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k?.startsWith('epl_news_fixed_ids_')&&k!==todayNewsIdsKey(today))localStorage.removeItem(k)}
}
function currentNewsNoteId(){const sense=news.senses[news.senseIndex];return sense?`${normalizeSelectedWord(sense.word)}|${sense.partOfSpeech||'unknown'}`:'';}
const profiles=()=>{try{return JSON.parse(localStorage.getItem(storeKey))||[];}catch{return []}};
function cacheProfile(){
  if(!profile)return;
  const entries=profiles(),index=entries.findIndex(p=>p.id===profile.id);
  if(index>=0)entries[index]=profile;else entries.push(profile);
  localStorage.setItem(storeKey,JSON.stringify(entries));
  localStorage.setItem(activeKey,profile.id);
  return true;
}
function saveProfile(){
  if(!cacheProfile())return;
  if(cloudMode&&syncController){
    localStorage.setItem(dirtyKey,JSON.stringify({profile,baseRevision:syncController.revision()}));
    syncController.queue(profile);
  }
}
function installRemoteProfile(result){
  profile=result.profile;
  ensureNewsNotes();
  ui.page='dashboard';
  syncController=createSyncController({revision:result.revision,
    save:(p,revision)=>cloud.save(p.displayName,p,revision),
    onStatus:s=>{
      ui.syncStatus=s;
      if(s==='saved')localStorage.removeItem(dirtyKey);
      else if(s==='pending') {
        const dirty=localStorage.getItem(dirtyKey);
        if(dirty){try{const meta=JSON.parse(dirty);meta.baseRevision=syncController.revision();localStorage.setItem(dirtyKey,JSON.stringify(meta))}catch{}}
      }
      updateSyncStatus();
    }});
  ui.syncStatus='saved';
  localStorage.setItem('epl_cloud_name_v1',profile.displayName);
  let recovered=false;
  const stored=localStorage.getItem(dirtyKey);
  if(stored){try{
    const pending=JSON.parse(stored);
    if(pending.profile?.id===profile.id&&pending.baseRevision===result.revision){
      profile=pending.profile;recovered=true;
    }else if(pending.profile?.id===profile.id){ui.syncStatus='conflict'}
  }catch{}}
  const alreadyAssigned=Boolean(profile.assignments[String(profile.currentSession)]);
  ensureAssignment(profile,sentences);
  cacheProfile();
  if(recovered||!alreadyAssigned)saveProfile();
}
function updateSyncStatus(){const node=$('#sync-status');if(!node)return;
  const descriptions={local:'로컬 저장',saved:'저장 완료',saving:'저장 중...',pending:'저장 대기...',conflict:'동기화 충돌',error:'저장 실패'};
  node.textContent=descriptions[ui.syncStatus]||ui.syncStatus;
  node.className='offline-tag '+(['error','conflict'].includes(ui.syncStatus)?'sync-alert':'');
}

const flash=(message)=>{$('#toast-root').innerHTML=`<div class="toast">${esc(message)}</div>`;setTimeout(()=>{const x=$('#toast-root');if(x)x.innerHTML='';},3500)};
async function fetchJSON(relative){const r=await fetch(new URL(relative,import.meta.url),{cache:'no-cache'});if(!r.ok)throw new Error(`파일을 불러오지 못했습니다: ${relative} (${r.status})`);return r.json()}
async function boot(){try{
  const manifest=await fetchJSON('../data/sentences/manifest.json');
  const shards=await Promise.all(manifest.shards.map(s=>fetchJSON('../data/sentences/'+s.path.split('/').at(-1))));
  sentences=shards.flatMap(d=>d.sentences);
  validateSentences(sentences);
  sentenceMap=new Map(sentences.map(s=>[s.id,s]));
  const cfg=await fetchJSON('../config.json');
  cloudMode=cfg.mode==='supabase';
  if(cloudMode){
    cloud=createRemoteRepository(cfg);
    collocations={phrases:[],connections:[],definitions:[]};
    const name=localStorage.getItem('epl_cloud_name_v1');
    if(name){try{installRemoteProfile(await cloud.login(name))}catch(e){ui.error=e.message;ui.syncStatus='error'}}
  }else{
    collocations=await fetchJSON('../data/collocations/editorial_seed.json');
    const id=localStorage.getItem(activeKey);
    profile=profiles().find(p=>p.id===id)||null;
    ensureNewsNotes();
    if(profile){ui.page='dashboard';const had=Boolean(profile.assignments[String(profile.currentSession)]);ensureAssignment(profile,sentences);if(!had)saveProfile()}
  }
  news.window=seoulPublicationWindow();
  pruneOldNewsKeys(news.window.day);
  try{ news.service=createNewsRepository(cfg); }catch{news.service=null;}
  ui.loaded=true;render();
}catch(err){app.innerHTML=`<div class="fatal"><h1>학습 데이터를 불러오지 못했어.</h1><p>${esc(err.message)}</p><p>로컬 서버에서 열어줘. <code>python -m http.server 8000</code></p></div>`;console.error(err)}}
async function setCollocation(phrase){
  const term=String(phrase||'').trim().toLowerCase();
  if(term!==ui.searchPhrase){collocationShowAll=false;collocationExamples=[]}
  ui.searchPhrase=term;
  if(!term){ui.collocationLoading=false;ui.collocationError='';collocationExamples=[];render();return}
  if(!cloudMode){render();return}
  ui.collocationLoading=true;ui.collocationError='';render();
  try{
    const result=await cloud.collocation(phrase);
    collocationExamples=result.examples||[];
    collocations.connections=collocations.connections.filter(e=>e.from!==phrase).concat(result.connections);
    collocations.definitions=collocations.definitions.filter(d=>d.phrase!==phrase);
    if(result.definition)collocations.definitions.push(result.definition);
    collocations.phrases=[...new Set([...collocations.phrases,phrase,...result.connections.map(e=>e.to)])];
  }catch(e){ui.collocationError=e.message}
  ui.collocationLoading=false;render();
}

// Contour-traced from the bulldog in the approved U.come design mock-up.
// Vector geometry is a graphic asset only; user records and learning IDs are untouched.
const bulldogSvg=`<svg viewBox="0 0 80 69" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" fill-rule="evenodd"><path d="M5,16 L5,17 L3,19 L3,22 L6,28 L9,31 L11,31 L12,30 L13,31 L13,33 L12,34 L12,38 L11,39 L11,45 L12,46 L12,49 L15,53 L15,61 L20,66 L24,68 L28,68 L32,66 L35,68 L40,68 L41,67 L43,68 L49,68 L52,66 L54,66 L55,67 L62,67 L68,62 L69,60 L69,57 L70,56 L69,53 L71,51 L72,47 L73,46 L73,37 L72,36 L71,32 L72,31 L75,31 L77,29 L79,25 L79,17 L69,7 L65,5 L61,5 L57,7 L53,11 L51,11 L50,10 L34,10 L33,11 L31,11 L28,8 L23,5 L18,5 L16,6 L6,16Z M17,54 L19,51 L19,49 L21,47 L23,43 L34,33 L35,34 L35,38 L39,40 L41,42 L40,43 L36,43 L34,44 L30,48 L28,55 L26,58 L26,63 L27,63 L29,60 L32,49 L38,44 L46,44 L51,47 L53,49 L56,62 L59,62 L59,60 L58,59 L58,57 L57,56 L57,54 L55,51 L54,47 L49,43 L45,43 L43,41 L44,40 L48,39 L49,38 L49,36 L47,35 L45,38 L39,38 L36,34 L38,32 L46,32 L47,33 L49,33 L51,35 L55,37 L63,45 L67,54 L67,59 L61,65 L59,65 L58,66 L54,63 L50,65 L34,65 L31,63 L30,63 L28,65 L23,65 L18,61 L17,59Z M14,35 L21,20 L25,16 L31,13 L34,13 L35,12 L40,12 L41,13 L43,13 L44,12 L49,12 L50,13 L56,14 L62,19 L70,34 L71,44 L70,45 L70,48 L68,50 L64,43 L58,37 L54,35 L51,32 L47,31 L46,30 L38,30 L37,31 L33,32 L31,34 L27,36 L21,42 L18,48 L16,50 L14,48 L14,45 L13,44 L13,41 L14,40Z M34,27 L32,27 L31,28 L27,28 L24,30 L24,32 L25,33 L27,33 L26,31 L28,29 L32,30 L32,29 L34,28Z M49,26 L49,27 L51,28 L53,30 L53,31 L55,29 L56,29 L58,31 L56,33 L59,33 L60,30 L58,28 L53,28 L51,26Z M61,7 L64,7 L66,8 L78,20 L78,22 L76,26 L73,29 L67,23 L63,16 L63,14 L62,13 L60,15 L56,12 L56,11Z M25,9 L28,12 L24,15 L22,13 L19,19 L17,21 L16,24 L11,29 L10,29 L7,25 L6,19 L18,8 L21,7Z"/></svg>`;
function brand(){return `<button class="brand brand-button" type="button" data-act="dashboard" aria-label="U.come 대시보드"><span class="brandmark">${bulldogSvg}</span><span><span class="brandname">U.come</span><span class="branddesc">ENGLISH PATTERN LAB</span></span></button>`}

function renderAuth(){app.innerHTML=`<div class="auth-screen ${ui.authTransition?'auth-leaving':''}"><section class="auth-left"><div class="auth-brand">${brand()}</div><div class="auth-hero"><div class="eyebrow">LEARN THE PATTERNS</div><h1>English,<br/>one pattern<br/>at a time.</h1></div><div class="auth-foot">U.come · Your learning space</div></section><section class="auth-right"><div class="auth-card"><div class="eyebrow">WELCOME TO U.COME</div><div class="auth-title">${ui.authMode==='register'?'영어 학습 시작하기':'다시 만나서 반가워'}</div><div class="auth-tabs"><button class="auth-tab ${ui.authMode==='register'?'active':''}" data-act="auth-mode" data-val="register">회원가입</button><button class="auth-tab ${ui.authMode==='login'?'active':''}" data-act="auth-mode" data-val="login">기존 사용자</button></div><form id="auth-form"><label class="label" for="name">사용자 이름</label><input class="field" id="name" name="name" maxlength="60" autocomplete="nickname" placeholder="이름을 입력하세요" required/><div class="auth-error">${esc(ui.error)}</div><button class="btn primary" style="width:100%" type="submit" ${ui.authBusy?'disabled':''}>${ui.authMode==='register'?'시작하기':'학습 이어하기'} →</button></form><p class="auth-bottom">${cloudMode?'학습 기록이 클라우드에 저장돼.':'이 브라우저에 학습 기록이 저장돼.'}</p></div></section></div>`}

const navs=[['learn','새 문장 학습','book-open'],['review','문장 복습','repeat'],['news','기사 읽기','newspaper'],['collocation','Collocation','link'],['notebook','학습장','bookmark']];
const collocationIconSvg='<svg class="collocation-icon" viewBox="0 0 240 156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="네 방향 곡선 화살표" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M120 78 C87 78 79 35 28 35 M120 78 C87 78 79 121 28 121 M120 78 C153 78 161 35 212 35 M120 78 C153 78 161 121 212 121"/><path d="M48 18 L27 35 L48 52 M48 104 L27 121 L48 138 M192 18 L213 35 L192 52 M192 104 L213 121 L192 138"/></svg>';
const navIcons={learn:'▣',review:'↻',news:'▤',collocation:collocationIconSvg,notebook:'☆'};
function navMarkup(){return `<nav class="nav-list" aria-label="학습 메뉴">${navs.map(([key,label])=>`<button class="nav-btn nav-${key} ${ui.page===key||ui.page==='newsDetail'&&key==='news'?'active':''}" data-act="nav" data-val="${key}"><span class="nav-icon">${navIcons[key]}</span><span>${label}</span></button>`).join('')}</nav>`}
function shell(content){
  const dashboard=ui.page==='dashboard';
  const menu=(!dashboard&&ui.menuOpen)?'<div class="drawer-layer"><button class="drawer-backdrop" data-act="menu-dismiss" aria-label="메뉴 닫기"></button><aside class="menu-drawer" aria-label="학습 메뉴"><div class="drawer-top">'+brand()+'<button class="drawer-close" data-act="menu-dismiss" aria-label="닫기">×</button></div>'+navMarkup()+'<div class="drawer-bottom"><button class="btn" data-act="dashboard">대시보드</button><button class="btn" data-act="logout">로그아웃</button></div></aside></div>':'';
  const menuButton=dashboard?'':'<button class="menu-trigger" data-act="toggle-menu" aria-label="메뉴 열기" title="메뉴"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6H20M4 12H20M4 18H20"/></svg></button>';
  const warning=cloudMode&&['error','conflict'].includes(ui.syncStatus)?'<div class="notice sync-notice" role="alert">클라우드 저장에 문제가 있어. 기존 학습 기록은 보존해 줘. <button class="btn" data-act="retry-sync">다시 시도</button></div>':'';
  return '<div class="shell theme-'+ui.page+(dashboard?' shell-dashboard':'')+(ui.authTransition?' dashboard-arriving':'')+'">'+
    '<header class="app-header">'+menuButton+brand()+'</header>'+menu+
    '<main class="main"><div class="main-inner">'+warning+'<div class="view-body">'+content+'</div></div></main>'+
    '<span id="sync-status" class="sr-only" role="status" aria-live="polite"></span></div>';
}

function navLabel(){return navs.find(([id])=>id===ui.page)?.[1]||'대시보드'}
const heading=(kicker,title,desc='')=>`<div class="view-header"><div><div class="eyebrow">${kicker}</div><h1 class="page-title">${title}</h1></div>${desc?`<p class="subtitle">${desc}</p>`:''}</div>`;

function renderDashboard(){
  const progress=sessionProgress(profile);
  return '<section class="dashboard-head"><div class="dashboard-greeting"><div class="eyebrow">YOUR LEARNING SPACE</div><h1>안녕하세요, '+esc(profile.displayName)+'!</h1><p>'+profile.currentSession+'차시 · 새 문장 '+progress.newDone+'/5 · 복습 '+progress.reviewDone+'/'+progress.reviewTotal+'</p></div><button class="dashboard-logout" data-act="logout" aria-label="로그아웃">로그아웃 <span aria-hidden="true">↗</span></button><div class="dash-bulldog">'+bulldogSvg+'</div></section>'+
   '<div class="dashboard-grid">'+navs.map(([key,label],i)=>'<button class="dash-tile dash-'+key+'" data-act="nav" data-val="'+key+'"><span class="dash-symbol">'+navIcons[key]+'</span><span>'+label+'</span><span class="dash-arrow">↗</span></button>').join('')+'</div>'+
   '<div class="dashboard-actions"><button class="dashboard-calendar" data-act="calendar" title="학습 기록 달력" aria-label="학습 기록 달력"><span class="calendar-emoji" aria-hidden="true">🗓️</span></button></div>';
}

function renderCalendar(){
  const parts=ui.calendarView.split('-').map(Number);
  const month=calendarMonth(parts[0],parts[1]);
  const today=todayInSeoul();
  // calendarMonth.blank uses Monday-first for legacy callers; rotate to Sunday-first here.
  const cells=Array((month.blank+1)%7).fill(0).concat(month.days);
  const date=(day)=>ui.calendarView+'-'+String(day).padStart(2,'0');
  const weekdays=['일','월','화','수','목','금','토'];
  return '<div class="calendar-view calendar-full"><section class="panel calendar-main"><div class="calendar-heading"><div class="calendar-month-control"><button class="btn" data-act="calendar-month" data-val="-1" aria-label="이전 달">‹</button><h2>'+month.year+'년 '+month.month+'월</h2><button class="btn" data-act="calendar-month" data-val="1" aria-label="다음 달">›</button></div><button class="calendar-close" data-act="calendar-close" aria-label="달력 닫기" title="달력 닫기">×</button></div>'+
    '<div class="calendar-grid">'+weekdays.map((day,i)=>'<span class="calendar-weekday '+(i===6?'weekend-saturday':i===0?'weekend-sunday':'')+'">'+day+'</span>').join('')+
    cells.map((n,i)=>{
      if(!n)return '<span class="calendar-blank" aria-hidden="true"></span>';
      const key=date(n),entry=dailyActivity(profile,key);
      const saturday=i%7===6,sunday=i%7===0;
      const sentences=entry.sentenceSessions.map(x=>esc(x)+'차시').join('·');
      const reviews=entry.reviewSessions.map(x=>esc(x)+'차시').join('·');
      const rec=[
        sentences?'<span class="cal-activity cal-sentence">문장 '+sentences+'</span>':'',
        reviews?'<span class="cal-activity cal-review">복습 '+reviews+'</span>':'',
        entry.articleIds.length?'<span class="cal-activity cal-news">기사 '+entry.articleIds.length+'편</span>':''
      ].join('');
      const summary='문장 '+(sentences||'없음')+', 복습 '+(reviews||'없음')+', 기사 '+entry.articleIds.length+'편';
      return '<button class="calendar-day '+(saturday?'calendar-saturday ':sunday?'calendar-sunday ':'')+
        (key===ui.calendarSelected?'selected ':'')+(key===today?'today ':'')+(rec?'studied':'')+
        '" data-act="calendar-day" data-val="'+key+'" title="'+key+' · '+summary+'" aria-label="'+key+' '+summary+
        '" aria-pressed="'+(key===ui.calendarSelected?'true':'false')+'"><span class="cal-day-number">'+n+'</span><span class="cal-activities">'+rec+'</span></button>';
    }).join('')+'</div><p class="cal-footnote">학습 완료 기록은 기능 도입일 이후부터 표시돼.</p></section></div>';
}

function scoreBoxes(item){
  const box=(title,raw,kind)=>{const value=Math.max(0,Math.min(100,Number(raw)||0));const hue=Math.round(217-(value/100)*209);return '<div class="score-box"><div class="score-head"><span>'+title+'</span><strong>'+value+'/100</strong></div><div class="score-bar '+kind+'" role="meter" aria-label="'+title+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+value+'"><span style="width:'+value+'%;background:linear-gradient(90deg,#3268c4,hsl('+hue+' 72% 54%))"></span></div></div>';};
  return '<div class="score-grid">'+box('난이도',item?.difficulty,'difficulty')+box('실용성',item?.practicality,'practicality')+'</div>';
}

const progressBar=(done,total)=>`<div class="progress-track"><div class="progress-fill" style="width:${total?100*done/total:0}%"></div></div>`;
function sentenceCard(s,actions=true){if(!s)return `<div class="notice">기존 차시에 배정된 문장이 새 JSON에서 사라졌어. 고유 ID 복구가 필요해.</div>`;const starred=profile.starredSentenceIds.includes(s.id);return `<div class="sentence-study-grid"><div class="sentence-focus"><div class="inline-title"><div class="overline">${esc(s.cefr)} · ${esc(s.patternKey.replaceAll('_',' '))}</div><button aria-label="${starred?'별표 해제':'별표 추가'}" title="학습장 ${starred?'제외':'추가'}" class="star ${starred?'active':''}" data-act="star-sentence" data-id="${esc(s.id)}">${starred?'★':'☆'}</button></div><div class="lesson-expression">${esc(s.text)}</div><p class="translation">${esc(s.ko)}</p></div><aside class="sentence-score">${scoreBoxes(s)}</aside></div><div class="sentence-extras"><div class="callout"><div class="callout-heading">STRUCTURE · 핵심 표현</div><p><strong>${esc(s.pattern)}</strong><br/>${esc(s.patternExplanation)}</p></div><div class="button-row lesson-media"><button class="btn soft" data-act="youglish" data-query="${esc(s.youglishQuery||s.pattern)}">▶ 원어민 듣기 + 쉐도잉</button></div></div>`}

function renderLearn(){
  const ids=profile.assignments[String(profile.currentSession)]||[];
  const idx=Math.min(ui.selectedIndex,Math.max(0,ids.length-1));ui.selectedIndex=idx;
  const sentence=sentenceMap.get(ids[idx]);
  const done=profile.completedSentenceIds.includes(ids[idx]);
  const progress=sessionProgress(profile);
  return '<div class="lesson-title-row">'+heading('NEW SENTENCES','새 문장 학습')+'<div class="lesson-inline-status"><strong>'+profile.currentSession+'차시</strong><span>'+progress.newDone+' / '+(progress.newTotal||5)+'</span></div></div>'+
    '<section class="panel viewport-panel lesson-panel"><div class="lesson-list">'+
    ids.map((id,i)=>'<button data-act="select-sentence" data-val="'+i+'" class="number-pill '+(i===idx?'active ':'')+(profile.completedSentenceIds.includes(id)?'done':'')+'">'+(i+1)+(profile.completedSentenceIds.includes(id)?' ✓':'')+'</button>').join('')+'</div>'+
    '<div class="pane-scroll lesson-scroll">'+(ids.length?sentenceCard(sentence,false):'<p class="info-small">등록된 문장이 없어.</p>')+'</div>'+
    '<div class="pane-actions lesson-actions"><button class="btn" data-act="prev-sentence" '+(idx===0?'disabled':'')+'>← 이전</button><button class="btn primary" data-act="complete-new" data-id="'+esc(sentence?.id||'')+'" '+(done||!sentence?'disabled':'')+'>'+(done?'✓ 완료':'✓ 학습 완료')+'</button><button class="btn" data-act="next-sentence" '+(idx===ids.length-1?'disabled':'')+'>다음 →</button></div></section>';
}

function reviewRows(offset){const info=dueReviews(profile).find(r=>r.offset===offset);return info?info.ids:[]}
function renderReview(){
 const queue=reviewQueue(profile);
 const current=queue.pending[0];
 const sentence=current&&sentenceMap.get(current.id);
 const listening=current&&[3,20].includes(current.offset);
 const progress=`${queue.done} / ${queue.total}`;
 return heading('REVIEW','문장 복습')+`
 <div class="lesson-header"><div class="lesson-session"><strong>${profile.currentSession}차시 복습</strong><span>${progress}</span></div>${progressBar(queue.done,queue.total)}</div>
 <section class="panel viewport-panel review-panel"><div class="pane-scroll">
 ${!queue.total?'<div class="empty">현재 차시에 복습할 문장이 없어.</div>':!current?'<div class="empty"><strong>복습 완료 ✓</strong></div>':!sentence?`<div class="notice">문장 ${esc(current.id)}의 데이터가 없어. 기존 문장 ID를 확인해 줘.</div>`:listening?`
 <div class="review-card-index">LISTEN & REPEAT</div><div class="lesson-expression">${esc(sentence.text)}</div><p class="translation">${esc(sentence.ko)}</p>
 <div class="callout"><div class="callout-heading">PATTERN</div><p>${esc(sentence.youglishQuery||sentence.pattern)}</p></div>
 <button class="btn soft" data-act="youglish" data-query="${esc(sentence.youglishQuery||sentence.pattern)}">▶ 원어민 듣기</button>
 `:`
 <div class="review-card-index">WRITE & COMPARE</div><p class="review-topic">${esc(sentence.reviewPrompts?.[String(current.offset)]?.situationKo||'다음 상황을 영어로 표현해 봐.')}</p>
 <textarea class="field" id="reviewAnswer" placeholder="영어 문장을 작성해 봐.">${esc(ui.reviewDraft)}</textarea>
 <div class="button-row"><button class="btn soft" data-act="show-model">${ui.showModel?'정답 숨기기':'모범 답안 보기'}</button></div>
 ${ui.showModel?`<div class="model">${(sentence.reviewPrompts?.[String(current.offset)]?.modelAnswers||[sentence.text]).map(a=>`<div><strong>${esc(a)}</strong></div>`).join('')}</div>`:''}
 `}
 </div>
 ${current&&sentence?`<div class="pane-actions"><span class="news-small">${queue.done+1}번째 문장</span><button class="btn primary" data-act="complete-review" data-id="${esc(current.id)}" data-offset="${current.offset}">${listening?'듣기 완료':'확인 완료'} →</button></div>`:''}
 </section>`;
}
function renderCollocation(){
 if(!ui.searchPhrase.trim())return heading('COLLOCATION EXPLORER','Collocation')+
   '<div class="search-row"><input id="collocationInput" class="field" aria-label="찾을 단어나 표현" placeholder="찾을 단어나 표현을 입력하세요" value="" autocomplete="off"/><button class="btn primary" data-act="search-collocation">탐색</button></div>'+
   '<div class="collocation-layout"><section class="panel graph-panel viewport-panel collocation-idle"><div class="collocation-idle-illustration" aria-hidden="true">↗ &nbsp; ↖<span>↘ &nbsp; ↙</span></div><strong>어떤 단어의 연결을 살펴볼까?</strong><p>단어 또는 표현을 입력하면 앞뒤에 결합하는 표현을 탐색할 수 있어.</p></section><aside class="panel collocation-details viewport-panel collocation-idle-detail"><strong>연결 표현</strong><p>검색 결과에서 표현을 선택하면 의미와 예문을 볼 수 있어.</p></aside></div>';
 const edges=collocations.connections.filter(e=>e.from===ui.searchPhrase);
 const rankEvidence=(a,b)=>{
   const av=a.logDice!==null&&a.logDice!==undefined&&Number.isFinite(Number(a.logDice))?Number(a.logDice):null;
   const bv=b.logDice!==null&&b.logDice!==undefined&&Number.isFinite(Number(b.logDice))?Number(b.logDice):null;
   if(av!==null&&bv!==null&&av!==bv)return bv-av;
   if(av!==null&&bv===null)return -1;
   if(av===null&&bv!==null)return 1;
   const ap=Number.isFinite(Number(a.priority))?Number(a.priority):Infinity;
   const bp=Number.isFinite(Number(b.priority))?Number(b.priority):Infinity;
   return ap-bp||(Number(b.rawFrequency)||0)-(Number(a.rawFrequency)||0);
 };
 const leftAll=edges.filter(e=>e.direction==='left').sort(rankEvidence);
 const rightAll=edges.filter(e=>e.direction==='right').sort(rankEvidence);
 const evidenceLabel=e=>e.dataStatus==='corpus_candidate'&&Number.isFinite(Number(e.logDice))?` · ${Number(e.rawFrequency).toLocaleString()}회 · logDice ${Number(e.logDice).toFixed(1)}`:'';
 const left=collocationShowAll?leftAll:leftAll.slice(0,4);
 const right=collocationShowAll?rightAll:rightAll.slice(0,4);
 const def=collocations.definitions.find(d=>d.phrase===ui.searchPhrase);
 const starred=profile.starredCollocationPhrases.includes(ui.searchPhrase);
 const hidden=leftAll.length+rightAll.length-left.length-right.length;
 const moreButton=hidden?'<button class="btn soft" data-act="toggle-collocation-more">'+(collocationShowAll?'접기':'전체 '+(leftAll.length+rightAll.length)+'개 보기')+'</button>':'';
 const visibleCount=left.length+right.length;
 return heading('COLLOCATION EXPLORER','Collocation')+`<div class="search-row"><input id="collocationInput" class="field" placeholder="찾을 단어나 표현을 입력하세요" value="${esc(ui.searchPhrase)}" list="phrase-options"/><datalist id="phrase-options">${collocations.phrases.map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist><button class="btn primary" data-act="search-collocation">탐색</button></div><div class="collocation-layout"><section class="panel graph-panel viewport-panel"><div class="pane-scroll"><div class="segment-header" style="padding:10px 8px"><strong>${esc(ui.searchPhrase)}</strong><span class="chip">${cloudMode?'Supabase 연결 데이터':'시범 연결 데이터'}</span></div>${collocationGraph(left,right,ui.searchPhrase)}${ui.collocationLoading?'<p class="info-small">Supabase에서 연결 정보를 가져오는 중...</p>':''}${ui.collocationError?`<p class="notice">${esc(ui.collocationError)}</p>`:''}<div class="graph-axis"><span>← 앞에 연결되는 단어</span><span>뒤에 연결되는 단어 →</span></div><p class="graph-note">각 방향에서 근거 점수가 높은 4개씩 먼저 보여줘. OANC 수치는 사용 빈도와 결합 점수이며, 자동 추출 후보라 검토가 필요해.</p><div class="divider"></div><div class="segment-header"><strong>연결 후보</strong><span class="count">${visibleCount} / ${edges.length}개</span></div><div class="pill-row">${[...left,...right].map(e=>`<button class="btn" data-act="expand-phrase" data-val="${esc(e.to)}">${e.direction==='left'?'← ':'→ '}${esc(e.word)}${evidenceLabel(e)}</button>`).join('')||'<span class="muted small">이 표현에서 더 확장할 수 있는 후보가 없어.</span>'}${moreButton}</div></div></section><aside class="panel collocation-details viewport-panel"><div class="pane-scroll"><div class="overline">CURRENT EXPRESSION</div><div class="definition-title">${esc(ui.searchPhrase)}</div>${def?`<div class="chip green">완성된 학습 표현</div>${scoreBoxes(def)}<div class="callout"><div class="callout-heading">ENGLISH DEFINITION</div><p>${esc(def.en)}</p></div><h3 class="panel-title" style="margin-top:20px">한국어 의미</h3><p class="translation">${esc(def.ko)}</p><h3 class="panel-title" style="margin-top:20px">Examples</h3>${(def.examples||[]).map(([en,ko])=>`<div class="example">${esc(en)}<em>${esc(ko)}</em></div>`).join('')}<div class="divider"></div><button class="btn ${starred?'soft':'primary'}" data-act="star-collocation" data-val="${esc(ui.searchPhrase)}">${starred?'★ 학습장 별표 해제':'☆ 학습장에 별표 저장'}</button>`:`<p class="info-small">아직 학습용 정의가 없어. 아래 코퍼스 문장은 후보 결합을 확인하기 위한 실제 자료야.</p>${collocationExamples.length?`<h3 class="panel-title" style="margin-top:20px">OANC 문맥 예시</h3>${collocationExamples.map(([en,ko,source])=>`<div class="example">${esc(en)}${ko?`<em>${esc(ko)}</em>`:''}${source?`<small class="news-small">${esc(source)}</small>`:''}</div>`).join('')}`:''}`}<div class="divider"></div><button class="btn" data-act="reset-collocation">처음으로 돌아가기</button></div></aside></div>`
}

function collocationGraph(left,right,term){const cx=360,cy=190,radius=183;const nodes=[...left.map((e,i)=>({e,i,total:left.length,side:'left'})),...right.map((e,i)=>({e,i,total:right.length,side:'right'}))];const angleFor=(i,side)=>{let step=i===0?0:Math.ceil(i/2)*28*(i%2===1?1:-1);step=Math.max(-58,Math.min(58,step));return (side==='left'?180:0)+step};const lines=nodes.map(({e,i,side})=>{const rad=angleFor(i,side)*Math.PI/180,x=cx+radius*Math.cos(rad),y=cy-radius*Math.sin(rad),o=Math.max(.23,.72-i*.13);return `<line class="graph-line" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke-width="${Math.max(1.5,5-i)}" opacity="${o}"/>`}).join('');const labels=nodes.map(({e,i,side})=>{const rad=angleFor(i,side)*Math.PI/180,x=cx+radius*Math.cos(rad),y=cy-radius*Math.sin(rad),o=Math.max(.30,.75-i*.1);return `<g class="graph-label" data-act="expand-phrase" data-val="${esc(e.to)}" role="button" tabindex="0" aria-label="${esc(e.to)}로 확장"><rect x="${(x-64).toFixed(1)}" y="${(y-18).toFixed(1)}" width="128" height="36" rx="18" fill="${side==='left'?'#2563eb':'#0f766e'}" opacity="${o}"/><text x="${x.toFixed(1)}" y="${(y+5).toFixed(1)}" fill="#ffffff" font-size="${e.word.length>14?10:13}" text-anchor="middle">${esc(e.word)}</text></g>`}).join('');return `<svg class="graph" viewBox="0 0 720 380" role="img" aria-label="${esc(term)}의 앞뒤 단어 연결 그래프"><rect class="graph-bg" x="0" y="0" width="720" height="380" rx="18"/>${lines}<rect class="graph-center" x="265" y="164" width="190" height="52" rx="26"/><text class="graph-centertext" x="360" y="195" text-anchor="middle" font-size="${term.length>20?14:19}">${esc(term)}</text>${labels}</svg>`}
function renderNotebook(kind){const sentenceKind=kind==='sentences',ids=sentenceKind?profile.starredSentenceIds:profile.starredCollocationPhrases;return `<section class="panel viewport-panel notebook-items"><div class="notebook-head"><h2 class="panel-title" style="margin:0">별표한 ${sentenceKind?'문장':'표현'}</h2><span class="badge-count">${ids.length}개</span></div>${!ids.length?`<div class="empty"><div class="empty-icon">☆</div><strong>아직 별표한 표현이 없어.</strong>학습 화면에서 마음에 드는 문장이나 표현에 별표를 눌러봐.</div>`:ids.map(id=>{const s=sentenceKind?sentenceMap.get(id):collocations.definitions.find(d=>d.phrase===id);return `<div class="notebook-card"><div style="min-width:0;flex:1"><div class="notebook-text">${esc(sentenceKind?(s?.text||id):id)}</div><div class="notebook-translation">${esc(sentenceKind?(s?.ko||'현재 JSON에서 찾을 수 없는 문장이야.'):(s?.ko||''))}</div>${s?`<div class="notebook-score">난이도 ${s.difficulty} · 실용성 ${s.practicality}</div>`:''}</div><button class="star active" aria-label="별표 해제" data-act="${sentenceKind?'star-sentence':'star-collocation'}" data-${sentenceKind?'id':'val'}="${esc(id)}">★</button></div>`}).join('')}</section>`}

function newsCard(a){
  const chosen=a.id===news.currentId;
  return `<button class="news-story ${chosen?'active':''}" data-act="news-select" data-val="${esc(a.id)}">
    <span class="news-kicker">${esc(a.sectionName||'News')} · ${esc(new Date(a.webPublicationDate).toLocaleTimeString('en-GB',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'}))} KST</span>
    <strong>${esc(a.webTitle)}</strong><span class="news-small">${esc(a.byline||'The Guardian')}</span>
  </button>`;
}
function renderNewsDictionary(){
  const selected=news.senses[news.senseIndex];const savedId=currentNewsNoteId();
  const starred=Boolean(savedId && (profile.starredNewsWords||[]).some(n=>n.id===savedId));
  return `<aside class="panel news-dictionary viewport-panel" aria-live="polite"><div class="overline">DICTIONARY · 학습 도구</div>
  <h2 class="panel-title">단어 검색</h2>
  <form id="news-word-form" class="news-word-form"><input id="news-word-input" class="field" name="word" autocomplete="off" placeholder="예: agreement" value="${esc(news.word)}" aria-label="찾을 영어 단어"/><button class="btn primary" type="submit">검색</button></form>
  <div class="dictionary-scroll">
  ${news.dictionaryLoading?'<div class="notice">사전에서 뜻을 찾는 중...</div>':''}
  ${news.dictError?`<div class="notice">${esc(news.dictError)}</div>`:''}
  ${!news.senses.length&&!news.dictionaryLoading?'<p class="info-small">영어 단어를 선택하면 여러 의미와 예문을 볼 수 있어.</p>':''}
  ${news.senses.length?`<h3 class="definition-title">${esc(news.word)}</h3>
  <div class="news-sense-list">${news.senses.slice(0,6).map((sense,i)=>`<button class="news-sense ${i===news.senseIndex?'active':''}" data-act="news-sense" data-val="${i}"><span class="news-small">${esc(sense.partOfSpeech||'word')}</span><span>${esc(sense.definition)}</span>${sense.example?`<em>${esc(sense.example)}</em>`:''}</button>`).join('')}</div>
  ${news.collocations.length?`<div class="divider"></div><div class="callout-heading">DATABASE COLLOCATIONS</div><div class="pill-row">${news.collocations.map(item=>`<button class="chip" data-act="news-to-collocation" data-val="${esc(item.to)}">${esc(item.to)}</button>`).join('')}</div>`:''}
  <button class="btn ${starred?'soft':'primary'}" data-act="news-note-toggle">${starred?'★ 암기노트에서 제거':'☆ 이 의미를 암기노트에 저장'}</button>
  <p class="news-small">사전: <a href="https://dictionaryapi.dev/" target="_blank" rel="noopener noreferrer">Free Dictionary API</a> · <a href="${esc(selected?.dictionaryUrl||'https://en.wiktionary.org/') }" target="_blank" rel="noopener noreferrer">Wiktionary 원문</a> (CC BY-SA)</p>`:''}
  </div></aside>`;
}
function renderNews(){
 const info=news.window||seoulPublicationWindow();
 return heading('THE GUARDIAN','기사 읽기')+
 '<div class="news-list-bar"><span>'+esc(info.previousDay)+'까지 발행된 최신 기사</span><button class="btn" data-act="news-reload">↻ 새로고침</button></div>'+
 (news.loading?'<div class="info-small">기사를 불러오는 중...</div>':'')+
 (news.error?'<div class="notice">'+esc(news.error)+'</div>':'')+
 '<div class="news-card-grid">'+(news.articles.map((a,i)=>'<button class="news-grid-card" data-act="news-select" data-val="'+esc(a.id)+'"><span class="news-card-index">0'+(i+1)+'</span><span class="news-card-section">'+esc(a.sectionName||'NEWS')+'</span><strong>'+esc(a.webTitle)+'</strong><span class="news-card-foot">'+esc(a.byline||'The Guardian')+' <b>↗</b></span></button>').join('')||(!news.loading?'<div class="empty">표시할 기사가 없어.</div>':''))+'</div>';
}
function renderNewsDetail(){
 const selected=news.articles.find(a=>a.id===news.currentId);
 if(!selected)return heading('THE GUARDIAN','기사 읽기')+'<button class="btn" data-act="news-back">← 목록으로</button>';
 const source=selected.webUrl?.startsWith('https://www.theguardian.com/')?selected.webUrl:'';
 const completed=dailyActivity(profile,todayInSeoul()).articleIds.includes(selected.id);
 const ready=news.article?.id===selected.id&&news.article?.bodyHtml&&news.article?.fullTextApproved&&Date.now()-news.articleLoadedAt<23*60*60*1000;
 const reader=ready?'<iframe class="news-article-frame" id="news-article-frame" title="Guardian 기사 원문" data-article-id="'+esc(selected.id)+'" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" srcdoc="'+esc(buildGuardianArticleDocument(news.article.bodyHtml,news.readerScroll))+'"></iframe>':'<div class="pane-scroll"><div class="news-permission">'+(news.articleLoading?'본문을 불러오는 중...':news.error?esc(news.error):'본문을 표시할 수 없어.')+'</div></div>';
 return '<div class="article-toolbar"><button class="btn" data-act="news-back">← 기사 목록</button><span>THE GUARDIAN · '+esc(selected.sectionName||'News')+'</span><button class="btn article-complete '+(completed?'completed':'')+'" data-act="news-complete">'+(completed?'✓ 학습 완료':'✓ 학습완료')+'</button></div>'+
 '<div class="article-layout"><section class="panel news-reading viewport-panel"><div class="article-meta"><h1 class="news-headline">'+esc(selected.webTitle)+'</h1><span>'+esc(selected.byline||'The Guardian')+'</span></div>'+reader+
 '<div class="guardian-attribution"><a target="_blank" rel="noopener noreferrer" href="'+esc(source||'https://www.theguardian.com/')+'"><img width="116" alt="Powered by The Guardian" src="https://static.guim.co.uk/sys-images/Guardian/Pix/pictures/2010/03/01/poweredbyguardianBLACK.png"/> 원문 열기 ↗</a><span>© Guardian News & Media Limited</span></div></section>'+renderNewsDictionary()+'</div>';
}

function renderNewsNotebook(){
  ensureNewsNotes();const items=profile.starredNewsWords;
  return `<section class="panel viewport-panel notebook-items"><div class="notebook-head"><h2 class="panel-title">뉴스 단어 암기노트</h2><span class="badge-count">${items.length}개</span></div>
  ${items.length?items.map(n=>`<div class="notebook-card"><div style="flex:1;min-width:0"><strong class="notebook-text">${esc(n.word)}</strong><span class="chip">${esc(n.partOfSpeech)}</span><p class="notebook-translation">${esc(n.definition)}</p><p class="news-small">${n.articleUrl?`<a href="${esc(n.articleUrl)}" target="_blank" rel="noopener noreferrer">기사 출처</a> · `:''}<a href="${esc(n.dictionaryUrl)}" target="_blank" rel="noopener noreferrer">Wiktionary</a> · CC BY-SA</p></div><button class="star active" data-act="news-note-remove" data-val="${esc(n.id)}" aria-label="저장 해제">★</button></div>`).join(''):'<div class="empty"><strong>아직 저장한 단어가 없어.</strong><p>뉴스에서 단어를 조회하고 직접 저장해 봐.</p></div>'}</section>`;
}
async function loadNews(force=false){
  const info=seoulPublicationWindow();
  if(news.window?.day!==info.day){news.articles=[];news.currentId='';news.article=null;news.readerScroll=0;news.articleLoadedAt=0;news.window=info;pruneOldNewsKeys(info.day)}
  if(news.articles.length&&!force){render();return}
  if(!news.service){news.error='뉴스 API 서버 주소가 설정되지 않았어. Supabase guardian-news 기능을 배포해야 해.';render();return}
  news.loading=true;news.error='';render();
  try{
    const raw=localStorage.getItem(todayNewsIdsKey(info.day));let pinned=[];
    try{pinned=JSON.parse(raw||'[]')}catch{}
    const response=await news.service.list(info.day,pinned);
    news.fullTextApproved=Boolean(response.fullTextApproved);news.contextualApproved=Boolean(response.contextualAnalysisApproved);
    let selection=fixedDailyIds(pinned,response.items,info.cutoffUtc);
    if(pinned.length&&selection.length!==pinned.length){
      const found=new Map(selection.map(x=>[x.id,x]));
      for(const id of pinned){if(found.has(id))continue;
        try{const r=await news.service.article(id);if(r.item?.id===id)found.set(id,r.item)}catch{}
      }
      selection=pinned.map(id=>found.get(id)).filter(Boolean);
    }
    if(!pinned.length&&selection.length)localStorage.setItem(todayNewsIdsKey(info.day),JSON.stringify(selection.map(x=>x.id)));
    news.articles=selection;
    if(!news.articles.some(a=>a.id===news.currentId))news.currentId='';
    news.article=null;
  }catch(err){news.error=err.message||'뉴스를 불러오지 못했어.'}
  news.loading=false;render();
}
async function selectNewsArticle(id){
  news.currentId=id;ui.page='newsDetail';news.article=null;news.readerScroll=0;news.articleLoadedAt=0;
  news.articleLoading=true;news.error='';render();
  if(!news.service){news.articleLoading=false;render();return}
  try{
    const r=await news.service.article(id);
    if(news.currentId===id){
      news.article=r.item||null;
      news.articleLoadedAt=Date.now();
      const loadedAt=news.articleLoadedAt;
      // At most 23 hours in volatile browser memory; no Guardian body is persisted.
      setTimeout(()=>{
        if(news.currentId===id&&news.articleLoadedAt===loadedAt){
          news.article=null;news.articleLoadedAt=0;news.readerScroll=0;render();
        }
      },23*60*60*1000);
    }
  }catch(err){if(news.currentId===id)news.error=err.message}
  if(news.currentId===id){news.articleLoading=false;render()}
}
async function lookupNews(word,context='',fromSample=false){
  const clean=normalizeSelectedWord(word);if(!clean){news.dictError='영어 단어 한 개를 선택해 줘.';render();return}
  news.word=clean;news.context=context;news.fromSample=fromSample;news.dictError='';news.senses=[];news.collocations=[];news.dictionaryLoading=true;render();
  try{
    const [dict,related]=await Promise.all([
      lookupDictionaryWord(clean),
      cloudMode?cloud.collocation(clean).catch(()=>null):Promise.resolve({connections:(collocations?.connections||[]).filter(e=>e.from===clean)})
    ]);
    if(news.word!==clean)return;
    const edges=(related?.connections||[]).filter(e=>e.to&&e.from===clean);
    news.collocations=edges;
    news.senses=fromSample?rankSenses(dict.entries,context,edges.map(e=>e.to)):dict.entries;
    news.senseIndex=0;
    if(!news.senses.length)news.dictError='사전에서 뜻을 찾지 못했어. 원형 단어를 입력해 봐.';
  }catch(err){news.dictError=err.message||'사전 조회에 실패했어.'}
  news.dictionaryLoading=false;render();
}
function toggleNewsNote(){const sense=news.senses[news.senseIndex];if(!sense)return;
  ensureNewsNotes();const item=createNewsWordNote(sense,news.articles.find(a=>a.id===news.currentId)?.webUrl||'',news.window?.day||'');
  const index=profile.starredNewsWords.findIndex(n=>n.id===item.id);
  if(index>=0)profile.starredNewsWords.splice(index,1);else profile.starredNewsWords.push(item);
  saveProfile();render();
}
function renderUnifiedNotebook(){
 const tabs=[['notebookSentences','문장 학습'],['notebookNews','뉴스 속 단어'],['notebookCollocations','Collocation']];
 const selected=tabs.some(t=>t[0]===ui.notebookTab)?ui.notebookTab:'notebookSentences';
 return heading('YOUR COLLECTION','학습장')+
 '<div class="notebook-tabs">'+tabs.map(([id,label])=>'<button class="notebook-tab tab-'+id+' '+(id===selected?'active':'')+'" data-act="notebook-tab" data-val="'+id+'">'+label+'</button>').join('')+'</div>'+
 '<div class="notebook-body">'+(selected==='notebookNews'?renderNewsNotebook():renderNotebook(selected==='notebookSentences'?'sentences':'collocations'))+'</div>';
}
function render(){
 if(!ui.loaded)return;
 if(!profile){renderAuth();return}
 ensureNewsNotes();
 const wasAssigned=Boolean(profile.assignments[String(profile.currentSession)]);
 ensureAssignment(profile,sentences);
 if(!wasAssigned)saveProfile();
 let content;
 if(ui.page==='dashboard')content=renderDashboard();
 else if(ui.page==='learn')content=renderLearn();
 else if(ui.page==='review')content=renderReview();
 else if(ui.page==='news')content=renderNews();
 else if(ui.page==='newsDetail')content=renderNewsDetail();
 else if(ui.page==='collocation')content=renderCollocation();
 else if(ui.page==='notebook')content=renderUnifiedNotebook();
 else if(ui.page==='calendar')content=renderCalendar();
 else content=renderDashboard();
 app.innerHTML=shell(content);
 ui.authTransition=false;
}
function resetReviewView(){ui.reviewIndex=0;ui.showModel=false;ui.reviewDraft=''}
function commitAndAdvance(){const was=profile.currentSession;const advanced=advanceIfComplete(profile,sentences);if(advanced){ui.page='learn';ui.selectedIndex=0;resetReviewView();flash(`${was}차시 완료! ${profile.currentSession}차시가 열렸어.`)}saveProfile();render()}
async function doSignup(form){
  const name=String(new FormData(form).get('name')||'').trim().replace(/\s+/g,' ');
  if(!validName(name)){ui.error='이름을 1~60자로 입력해 줘.';renderAuth();return}
  if(ui.authBusy)return;
  ui.authBusy=true;ui.error='';const submit=form.querySelector('button[type="submit"]');if(submit)submit.disabled=true;
  try{
    if(cloudMode){
      const result=ui.authMode==='register'?await cloud.register(name):await cloud.login(name);
      installRemoteProfile(result);
    }else{
      const found=profiles().find(p=>normalizeName(p.displayName)===normalizeName(name));
      if(ui.authMode==='register'){
        if(found)throw new Error('이미 등록된 이름이야. 기존 사용자로 접속해 줘.');
        profile=createProfile(name);ensureAssignment(profile,sentences);saveProfile();
      }else{
        if(!found)throw new Error('등록된 이름이 없어. 회원가입 탭을 이용해 줘.');
        profile=found;ensureAssignment(profile,sentences);saveProfile();
      }
    }
    ui.error='';ui.page='dashboard';ui.authTransition=true;
    const screen=app.querySelector('.auth-screen');
    if(screen){screen.classList.add('auth-leaving');await new Promise(resolve=>setTimeout(resolve,440))}
    flash(`${name}님, 환영해!`);
  }catch(e){ui.error=e.message||'접속할 수 없어.'}
  finally{ui.authBusy=false;render()}
}

app.addEventListener('submit',evt=>{
  if(evt.target.id==='auth-form'){evt.preventDefault();void doSignup(evt.target);return}
  if(evt.target.id==='news-word-form'){evt.preventDefault();void lookupNews(new FormData(evt.target).get('word'));return}
});
app.addEventListener('mouseup',evt=>{
  if(!evt.target.closest('#news-sample'))return;
  const selection=window.getSelection();const word=selection?.toString()?.trim();
  if(word&&normalizeSelectedWord(word))void lookupNews(word,readerSample,true);
});
app.addEventListener('click',evt=>{
 const btn=evt.target.closest('[data-act]');if(!btn)return;
 const {act,val,id,offset,query}=btn.dataset;
 if(act==='auth-mode'){ui.authMode=val;ui.error='';renderAuth();return}
 if(act==='dashboard'){if(profile){ui.page='dashboard';ui.menuOpen=false;render()}return}
 if(act==='nav'){
   ui.page=val;ui.menuOpen=false;resetReviewView();
   if(val==='collocation'){if(ui.searchPhrase.trim())void setCollocation(ui.searchPhrase);else render();}
   else if(val==='news')void loadNews();
   else render();
   return;
 }
 if(act==='calendar'){ui.page='calendar';ui.menuOpen=false;render();return}
 if(act==='calendar-close'){ui.page='dashboard';ui.menuOpen=false;render();return}
 if(act==='calendar-day'){ui.calendarSelected=val;render();return}
 if(act==='calendar-month'){
   const [y,m]=ui.calendarView.split('-').map(Number);
   const date=new Date(Date.UTC(y,m-1+Number(val),1));
   ui.calendarView=date.toISOString().slice(0,7);
   ui.calendarSelected=ui.calendarView+'-01';render();return
 }
 if(act==='notebook-tab'){ui.notebookTab=val;render();return}
 if(act==='toggle-menu'){ui.menuOpen=!ui.menuOpen;render();return}
 if(act==='menu-dismiss'){ui.menuOpen=false;render();return}
 if(act==='logout'){
   if(syncController)void syncController.flush();
   profile=null;syncController=null;localStorage.removeItem(activeKey);
   localStorage.removeItem('epl_cloud_name_v1');ui.menuOpen=false;ui.authMode='login';render();return
 }
 if(act==='select-sentence'){ui.selectedIndex=Number(val);render();return}
 if(act==='prev-sentence'){ui.selectedIndex=Math.max(0,ui.selectedIndex-1);render();return}
 if(act==='next-sentence'){ui.selectedIndex=Math.min(4,ui.selectedIndex+1);render();return}
 if(act==='complete-new'){
   addUnique(profile.completedSentenceIds,id);
   const ids=profile.assignments[String(profile.currentSession)]||[];
   if(ids.length===5&&ids.every(k=>profile.completedSentenceIds.includes(k)))recordActivity(profile,'sentenceSessions',profile.currentSession);
   const next=ids.findIndex(x=>!profile.completedSentenceIds.includes(x));
   if(next>=0)ui.selectedIndex=next;
   commitAndAdvance();return;
 }
 if(act==='complete-review'){
   addUnique(profile.reviewedKeys,reviewKey(profile.currentSession,Number(offset),id));
   resetReviewView();
   const pending=reviewQueue(profile);
   if(pending.total&&!pending.pending.length)recordActivity(profile,'reviewSessions',profile.currentSession);
   commitAndAdvance();return
 }
 if(act==='star-sentence'){toggle(profile.starredSentenceIds,id);saveProfile();render();return}
 if(act==='star-collocation'){toggle(profile.starredCollocationPhrases,val);saveProfile();render();return}
 if(act==='show-model'){const t=$('#reviewAnswer');if(t)ui.reviewDraft=t.value;ui.showModel=!ui.showModel;render();return}
 if(act==='search-collocation'){const term=($('#collocationInput')?.value||'').trim().toLowerCase();if(term)void setCollocation(term);return}
 if(act==='toggle-collocation-more'){collocationShowAll=!collocationShowAll;render();return}
 if(act==='expand-phrase'){void setCollocation(val);return}
 if(act==='reset-collocation'){void setCollocation('');return}
 if(act==='retry-sync'){syncController?.retry();render();return}
 if(act==='news-reload'){void loadNews(true);return}
 if(act==='news-select'){void selectNewsArticle(val);return}
 if(act==='news-back'){ui.page='news';news.article=null;news.articleLoadedAt=0;news.readerScroll=0;render();return}
 if(act==='news-complete'){
   if(!news.currentId)return;
   recordActivity(profile,'articleIds',news.currentId);saveProfile();render();flash('기사 학습을 기록했어.');return
 }
 if(act==='news-sense'){news.senseIndex=Number(val);render();return}
 if(act==='news-note-toggle'){toggleNewsNote();return}
 if(act==='news-note-remove'){ensureNewsNotes();profile.starredNewsWords=profile.starredNewsWords.filter(x=>x.id!==val);saveProfile();render();return}
 if(act==='news-to-collocation'){ui.page='collocation';void setCollocation(val);return}
 if(act==='youglish'){openYouglish(query);return}
});
app.addEventListener('keydown',evt=>{const node=evt.target.closest('svg [data-act]');if(node&&(evt.key==='Enter'||evt.key===' ')){evt.preventDefault();node.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
app.addEventListener('input',evt=>{if(evt.target.id==='reviewAnswer')ui.reviewDraft=evt.target.value});
app.addEventListener('keydown',evt=>{if(evt.key==='Enter'&&evt.target.id==='collocationInput'){evt.preventDefault();void setCollocation(evt.target.value.trim().toLowerCase())}});

// Official embedded player: playback is owned by YouGlish/YouTube; no audio scraping.
function openYouglish(query){const root=$('#modal-root');const external=buildYouglishUrl(query);root.innerHTML=`<div class="overlay" data-act="close-overlay"><div class="modal" role="dialog" aria-modal="true" aria-label="원어민 듣기 및 쉐도잉"><div class="modal-header"><div><h2 class="modal-title">YouGlish · 듣고 따라하기</h2><div class="info-small">핵심 표현: <strong>${esc(query)}</strong></div></div><button class="close" id="close-modal" aria-label="닫기">×</button></div><div class="yg-note">0.85배속 3회 → 1배속 1회 자동 재생을 시도해. 속도 제어가 적용되지 않으면 1배속으로 재생돼.</div><div class="yg-holder" id="yg-holder"><div id="yg-widget"></div><div class="info-small" id="yg-status">YouGlish 플레이어 연결 중...</div></div><div class="button-row" style="margin-top:12px"><button class="btn" id="replay-yg">↻ 다시 듣기</button><a class="btn" href="${esc(external)}" rel="noopener noreferrer" target="_blank">↗ YouGlish 사이트에서 듣기</a></div><div class="record-panel"><div class="record-title">내 목소리로 따라 말하기</div><div class="button-row"><button class="btn primary" id="start-record">● 녹음 시작</button><button class="btn" id="stop-record" disabled>■ 녹음 종료</button></div><div class="yg-note" id="record-status">마이크 권한을 허용한 뒤 녹음할 수 있어. 녹음은 서버로 전송되지 않아.</div><audio id="record-playback" controls style="display:none;width:100%;margin-top:12px"></audio></div><div class="yg-note">Powered by <a href="${esc(external)}" target="_blank" rel="noopener noreferrer">YouGlish.com</a> · 영상 재생이 차단되면 외부 사이트 링크를 이용해 줘.</div></div></div>`;$('#close-modal').addEventListener('click',closeModal);$('.overlay').addEventListener('click',e=>{if(e.target.classList.contains('overlay'))closeModal()});$('#replay-yg').addEventListener('click',()=>{try{ygWidget?.replay()}catch{window.open(external,'_blank','noopener')}});$('#start-record').addEventListener('click',startRecording);$('#stop-record').addEventListener('click',stopRecording);ygPlayCount=0;ygSequenceId++;loadYouglish(query,ygSequenceId)}
function updateYGStatus(text){const target=$('#yg-status');if(target)target.textContent=text}
function loadYouglish(query, sequence) {
  const initialize = () => {
    if (sequence !== ygSequenceId || !$('#yg-widget')) return;
    if (!window.YG?.Widget) { updateYGStatus('임베드 연결에 실패했어. 외부 링크로 들어 줘.'); return; }
    try {
      ygWidget = new window.YG.Widget('yg-widget', {
        width: 650,
        components: 2 + 4 + 8 + 16 + 64,
        events: {
          onFetchDone: event => {
            if (!event.totalResult) updateYGStatus('검색 결과가 없어. 다른 핵심 표현을 이용해 봐.');
          },
          onVideoChange: () => {
            ygPlayCount = 0;
            try { ygWidget.setSpeed(0.85); } catch {}
          },
          onPlayerReady: () => {
            try { ygWidget.setSpeed(0.85); } catch {}
          },
          onCaptionConsumed: () => {
            if (sequence !== ygSequenceId) return;
            ygPlayCount++;
            if (ygPlayCount < 4) {
              try {
                ygWidget.setSpeed(ygPlayCount < 3 ? 0.85 : 1);
                ygWidget.replay();
              } catch {
                updateYGStatus('자동 반복에 실패했어. 다시 듣기 버튼을 이용해 줘.');
              }
            } else {
              updateYGStatus('4회 반복을 마쳤어. 이제 직접 따라 말해 봐.');
            }
          },
          onError: () => updateYGStatus('영상 재생 오류가 있어. 외부 사이트 링크로 듣기를 시도해 줘.')
        }
      });
      ygWidget.fetch(query, 'english');
    } catch (err) {
      console.error(err);
      updateYGStatus('YouGlish 위젯을 실행할 수 없어. 외부 링크를 사용해 줘.');
    }
  };
  if (window.YG?.Widget) { initialize(); return; }
  window.onYouglishAPIReady = () => { ygScriptLoaded = true; initialize(); };
  if (!ygScriptLoaded && !$('#yg-api-script')) {
    const script = document.createElement('script');
    script.id = 'yg-api-script';
    script.src = 'https://youglish.com/public/emb/widget.js';
    script.async = true;
    script.onerror = () => updateYGStatus('YouGlish 스크립트를 불러오지 못했어. 외부 사이트로 열어 줘.');
    document.head.appendChild(script);
  } else if (ygScriptLoaded) {
    initialize();
  }
}
async function startRecording(){const status=$('#record-status');if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent='이 브라우저에서는 녹음 기능을 사용할 수 없어. HTTPS 또는 localhost 환경에서 실행해 줘.';return}try{mediaStream=await navigator.mediaDevices.getUserMedia({audio:true});recordChunks=[];mediaRecorder=new MediaRecorder(mediaStream);mediaRecorder.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data)};mediaRecorder.onstop=()=>{if(recordUrl)URL.revokeObjectURL(recordUrl);recordUrl=URL.createObjectURL(new Blob(recordChunks,{type:mediaRecorder.mimeType||'audio/webm'}));const audio=$('#record-playback');if(audio){audio.src=recordUrl;audio.style.display='block'}if(mediaStream){mediaStream.getTracks().forEach(t=>t.stop());mediaStream=null}const s=$('#record-status');if(s)s.textContent='녹음 완료. 아래 재생 버튼을 눌러 직접 비교해 봐.'};mediaRecorder.start();$('#start-record').disabled=true;$('#stop-record').disabled=false;status.textContent='녹음 중... 완료하면 종료를 눌러 줘.'}catch(err){status.textContent='마이크 접근이 허용되지 않았어. 권한을 확인해 줘.';console.warn(err)}}
function stopRecording(){if(mediaRecorder?.state==='recording')mediaRecorder.stop();const b=$('#stop-record');if(b)b.disabled=true;const s=$('#start-record');if(s)s.disabled=false}
function closeModal(){ygSequenceId++;try{ygWidget?.pause();ygWidget?.close()}catch{}ygWidget=null;if(mediaRecorder?.state==='recording')mediaRecorder.stop();if(mediaStream){mediaStream.getTracks().forEach(t=>t.stop());mediaStream=null}if(recordUrl){URL.revokeObjectURL(recordUrl);recordUrl=null}$('#modal-root').innerHTML=''}
window.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if($('#modal-root').innerHTML)closeModal();else if(ui.menuOpen){ui.menuOpen=false;render()}});
// The sandboxed Guardian frame has an opaque origin: never grant allow-same-origin.
// Accept only a user-selected single word, never article text or context.
window.addEventListener('message',event=>{
  const frame=document.getElementById('news-article-frame');
  if(!frame||event.source!==frame.contentWindow)return;
  const data=event.data;
  if(data?.type==='ucome-guardian-scroll'){
    if(Number.isFinite(data.y)&&data.y>=0)news.readerScroll=data.y;
    return;
  }
  if(data?.type==='ucome-guardian-selected-word'){
    const word=normalizeSelectedWord(data.word);
    if(word)void lookupNews(word,'',false);
  }
});

boot();
