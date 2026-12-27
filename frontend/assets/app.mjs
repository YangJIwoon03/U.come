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
const ui={authBusy:false, syncStatus:'local', collocationLoading:false, collocationError:'', page:'dashboard',authMode:'register',selectedIndex:0,searchPhrase:'permission',reviewIndex:0,showModel:false,reviewDraft:'',menuOpen:false,error:'',notice:'',loaded:false,authTransition:false,calendarView:todayInSeoul().slice(0,7),calendarSelected:todayInSeoul()};
let cloud=null,cloudMode=false,syncController=null, sentences=[],sentenceMap=new Map(),collocations=null,profile=null,mediaRecorder=null,mediaStream=null,recordChunks=[],recordUrl=null,ygWidget=null,ygScriptLoaded=false,ygPlayCount=0,ygSequenceId=0;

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
  const descriptions={local:'로컬 시험 모드',saved:'클라우드 저장 완료',saving:'저장 중...',pending:'저장 대기...',conflict:'다른 기기 수정 감지: 새로고침 필요',error:'저장 실패: 다시 저장 필요'};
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
  ui.searchPhrase=phrase;
  if(!cloudMode){render();return}
  ui.collocationLoading=true;ui.collocationError='';render();
  try{
    const result=await cloud.collocation(phrase);
    collocations.connections=collocations.connections.filter(e=>e.from!==phrase).concat(result.connections);
    collocations.definitions=collocations.definitions.filter(d=>d.phrase!==phrase);
    if(result.definition)collocations.definitions.push(result.definition);
    collocations.phrases=[...new Set([...collocations.phrases,phrase,...result.connections.map(e=>e.to)])];
  }catch(e){ui.collocationError=e.message}
  ui.collocationLoading=false;render();
}

const bulldogSvg=`<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="4.9" d="M28 22Q15 11 10 28Q7 44 22 46L25 35M72 22Q85 11 90 28Q93 44 78 46L75 35M24 31Q32 16 50 19Q68 16 76 31Q81 46 76 68Q73 81 62 85L50 91L38 85Q27 81 24 68Q19 46 24 31Z"/><path stroke-width="4.5" d="M34 51Q39 45 45 51M55 51Q61 45 67 51M40 62Q50 57 60 62L64 72Q62 80 50 81Q38 80 36 72Z"/><path stroke-width="3.8" d="M50 67V73M39 73Q45 77 50 73Q55 77 61 73M31 59Q23 63 29 72M69 59Q77 63 71 72"/><path stroke-width="4.2" d="M44 61Q50 55 56 61Q54 67 50 68Q46 67 44 61Z"/></g></svg>`;
function brand(){return `<button class="brand brand-button" type="button" data-act="dashboard" aria-label="U.come 대시보드"><span class="brandmark">${bulldogSvg}</span><span><span class="brandname">U.come</span><span class="branddesc">ENGLISH PATTERN LAB</span></span></button>`}

function renderAuth(){app.innerHTML=`<div class="auth-screen ${ui.authTransition?'auth-leaving':''}"><section class="auth-left"><div class="auth-brand">${brand()}</div><div class="auth-hero"><div class="eyebrow">LEARN THE PATTERNS</div><h1>English,<br/>one pattern<br/>at a time.</h1></div><div class="auth-foot">U.come · Your learning space</div></section><section class="auth-right"><div class="auth-card"><div class="eyebrow">WELCOME TO U.COME</div><div class="auth-title">${ui.authMode==='register'?'영어 학습 시작하기':'다시 만나서 반가워'}</div><div class="auth-tabs"><button class="auth-tab ${ui.authMode==='register'?'active':''}" data-act="auth-mode" data-val="register">회원가입</button><button class="auth-tab ${ui.authMode==='login'?'active':''}" data-act="auth-mode" data-val="login">기존 사용자</button></div><form id="auth-form"><label class="label" for="name">사용자 이름</label><input class="field" id="name" name="name" maxlength="60" autocomplete="nickname" placeholder="이름을 입력하세요" required/><div class="auth-error">${esc(ui.error)}</div><button class="btn primary" style="width:100%" type="submit" ${ui.authBusy?'disabled':''}>${ui.authMode==='register'?'시작하기':'학습 이어하기'} →</button></form><p class="auth-bottom">${cloudMode?'학습 기록이 클라우드에 저장돼.':'이 브라우저에 학습 기록이 저장돼.'}</p></div></section></div>`}

const navs=[['learn','새 문장 학습','book-open'],['review','문장 복습','repeat'],['news','기사 읽기','newspaper'],['collocation','Collocation','link'],['notebook','학습장','bookmark']];
const navIcons={learn:'▣',review:'↻',news:'▤',collocation:'◇',notebook:'☆'};
function navMarkup(){return `<nav class="nav-list" aria-label="학습 메뉴">${navs.map(([key,label])=>`<button class="nav-btn nav-${key} ${ui.page===key||ui.page==='newsDetail'&&key==='news'?'active':''}" data-act="nav" data-val="${key}"><span class="nav-icon">${navIcons[key]}</span><span>${label}</span></button>`).join('')}</nav>`}
function shell(content){
 const progress=sessionProgress(profile);const label=navs.find(([key])=>key===ui.page)?.[1]||(ui.page==='newsDetail'?'기사 읽기':ui.page==='calendar'?'학습 기록':'대시보드');
 return `<div class="shell theme-${ui.page}"><aside class="sidebar">${brand()}${navMarkup()}<div class="user-chip"><div class="avatar">${esc(profile.displayName.slice(0,1))}</div><div class="user-info"><div class="user-name">${esc(profile.displayName)}</div><div class="user-sub">${profile.currentSession}차시</div></div><button class="tiny-link" data-act="logout">로그아웃</button></div></aside>
 <div class="mobile-top">${brand()}<button class="btn" data-act="toggle-menu">☰</button></div>${ui.menuOpen?`<div class="mobile-menu">${navMarkup()}<button class="btn" data-act="logout">로그아웃</button></div>`:''}
 <main class="main"><div class="main-inner"><div class="topbar"><div class="crumb">${esc(label)}</div><div class="top-right"><span class="pill">${profile.currentSession}차시</span><span id="sync-status" class="offline-tag ${['error','conflict'].includes(ui.syncStatus)?'sync-alert':''}">${cloudMode?esc({saved:"저장 완료",saving:"저장 중",pending:"저장 대기",conflict:"동기화 충돌",error:"저장 실패"}[ui.syncStatus]||"클라우드"):"로컬 저장"}</span></div></div>${cloudMode&&['error','conflict'].includes(ui.syncStatus)?`<div class="notice sync-notice">학습 기록 동기화를 확인해 줘. ${ui.syncStatus==='error'?'<button class="btn" data-act="retry-sync">재시도</button>':''}</div>`:''}<div class="view-body">${content}</div></div></main></div>`
}
function navLabel(){return navs.find(([id])=>id===ui.page)?.[1]||'대시보드'}
const heading=(kicker,title,desc='')=>`<div class="view-header"><div><div class="eyebrow">${kicker}</div><h1 class="page-title">${title}</h1></div>${desc?`<p class="subtitle">${desc}</p>`:''}</div>`;

function renderDashboard(){
 const progress=sessionProgress(profile);
 const totalNews=Object.values(profile.activityLog||{}).reduce((a,x)=>a+(Array.isArray(x?.articleIds)?x.articleIds.length:0),0);
 return `<div class="dashboard-head"><div><div class="eyebrow">YOUR LEARNING SPACE</div><h1>안녕하세요, ${esc(profile.displayName)}!</h1><p>${profile.currentSession}차시 · 새 문장 ${progress.newDone}/5 · 복습 ${progress.reviewDone}/${progress.reviewTotal}</p></div><div class="dash-bulldog">${bulldogSvg}</div></div>
 <div class="dashboard-grid">${navs.map(([key,label],i)=>`<button class="dash-tile dash-${key}" data-act="nav" data-val="${key}"><span class="dash-symbol">${['▣','↻','▤','◇','☆'][i]}</span><span>${label}</span><span class="dash-arrow">↗</span></button>`).join('')}</div>
 <div class="dashboard-actions"><button class="calendar-launch" data-act="calendar"><span>🗓️</span><strong>학습 기록 달력</strong><span>→</span></button><button class="btn dash-logout" data-act="logout">로그아웃</button></div>`
}
function renderCalendar(){
 const parts=ui.calendarView.split('-').map(Number),month=calendarMonth(parts[0],parts[1]),today=todayInSeoul();
 const cells=Array(month.blank).fill(0).concat(month.days);
 const selected=dailyActivity(profile,ui.calendarSelected);
 const date=(n)=>ui.calendarView+'-'+String(n).padStart(2,'0');
 return `<div class="calendar-view"><div class="calendar-main panel"><div class="calendar-heading"><button class="btn" data-act="calendar-month" data-val="-1" aria-label="이전 달">‹</button><h2>${month.year}년 ${month.month}월</h2><button class="btn" data-act="calendar-month" data-val="1" aria-label="다음 달">›</button></div><div class="calendar-grid">${['월','화','수','목','금','토','일'].map(n=>`<span class="calendar-weekday">${n}</span>`).join('')}${cells.map(n=>n?`<button class="calendar-day ${date(n)===ui.calendarSelected?'selected':''} ${date(n)===today?'today':''} ${(()=>{const x=dailyActivity(profile,date(n));return x.sentenceSessions.length||x.reviewSessions.length||x.articleIds.length})()?'studied':''}" data-act="calendar-day" data-val="${date(n)}">${n}</button>`:'<span></span>').join('')}</div></div>
 <aside class="panel calendar-summary"><h2>${esc(ui.calendarSelected)}</h2><div class="calendar-row"><span>▣ 문장 학습</span><strong>${selected.sentenceSessions.length?selected.sentenceSessions.map(x=>x+'차시').join(', '):'기록 없음'}</strong></div><div class="calendar-row"><span>↻ 문장 복습</span><strong>${selected.reviewSessions.length?selected.reviewSessions.map(x=>x+'차시').join(', '):'기록 없음'}</strong></div><div class="calendar-row"><span>▤ 기사 읽기</span><strong>${selected.articleIds.length}편</strong></div><p class="news-small">기록 기능 도입 이후 완료한 학습부터 표시돼.</p></aside></div>`
}

function scoreBoxes(item){const d=item?.difficulty??0,p=item?.practicality??0;return `<div class="score-grid"><div class="score-box"><div class="score-head"><span>난이도</span><span>${d}/100</span></div><div class="score-bar difficulty"><span style="width:${d}%"></span></div><div class="score-sub">높을수록 복잡한 표현</div></div><div class="score-box"><div class="score-head"><span>실용성</span><span>${p}/100</span></div><div class="score-bar practicality"><span style="width:${p}%"></span></div><div class="score-sub">높을수록 활용도가 높은 표현</div></div></div>`}

const progressBar=(done,total)=>`<div class="progress-track"><div class="progress-fill" style="width:${total?100*done/total:0}%"></div></div>`;
function sentenceCard(s,actions=true){if(!s)return `<div class="notice">기존 차시에 배정된 문장이 새 JSON에서 사라졌어. 고유 ID 복구가 필요해.</div>`;const starred=profile.starredSentenceIds.includes(s.id);return `<div class="inline-title"><div class="overline">${esc(s.cefr)} · ${esc(s.patternKey.replaceAll('_',' '))}</div><button aria-label="${starred?'별표 해제':'별표 추가'}" title="학습장 ${starred?'제외':'추가'}" class="star ${starred?'active':''}" data-act="star-sentence" data-id="${esc(s.id)}">${starred?'★':'☆'}</button></div><div class="lesson-expression">${esc(s.text)}</div><p class="translation">${esc(s.ko)}</p>${scoreBoxes(s)}<div class="callout"><div class="callout-heading">STRUCTURE · 핵심 표현</div><p><strong>${esc(s.pattern)}</strong><br/>${esc(s.patternExplanation)}</p></div><div class="segment-header"><strong>YouGlish 검색어</strong><span class="chip green">전체 문장 아닌 핵심 표현</span></div><div class="button-row"><span class="chip">${esc(s.youglishQuery||s.pattern)}</span><button class="btn soft" data-act="youglish" data-query="${esc(s.youglishQuery||s.pattern)}">▶ 원어민 듣기 + 쉐도잉</button><a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(buildYouglishUrl(s.youglishQuery||s.pattern))}">↗ YouGlish 열기</a></div>${actions?`<div class="divider"></div><div class="button-row"><button class="btn primary wide" data-act="complete-new" data-id="${esc(s.id)}">✓ 학습 완료</button></div>`:''}`}
function renderLearn(){const ids=profile.assignments[String(profile.currentSession)]||[];const idx=Math.min(ui.selectedIndex,Math.max(0,ids.length-1));ui.selectedIndex=idx;const s=sentenceMap.get(ids[idx]),progress=sessionProgress(profile),done=profile.completedSentenceIds.includes(ids[idx]);return heading('SENTENCE LEARNING','새 차시',`현재 ${profile.currentSession}차시 · 새로운 문장 5개와 해당 차시 복습을 완료하면 다음 차시가 열려.`)+`<div class="stats"><div class="stat"><div class="stat-label">CURRENT SESSION</div><div class="stat-value">${String(profile.currentSession).padStart(2,'0')}</div><div class="stat-foot">진행 중인 차시</div></div><div class="stat"><div class="stat-label">NEW SENTENCES</div><div class="stat-value">${progress.newDone} / 5</div><div class="stat-foot">신규 문장 완료</div></div><div class="stat"><div class="stat-label">REVIEWS</div><div class="stat-value">${progress.reviewDone} / ${progress.reviewTotal}</div><div class="stat-foot">이번 차시 복습 완료</div></div></div><div class="split"><section class="panel"><div class="segment-header"><strong>이번 차시 문장</strong><span class="count">${idx+1} / ${ids.length}</span></div><div class="lesson-list">${ids.map((id,i)=>`<button data-act="select-sentence" data-val="${i}" class="number-pill ${i===idx?'active':''} ${profile.completedSentenceIds.includes(id)?'done':''}">${i+1}${profile.completedSentenceIds.includes(id)?'✓':''}</button>`).join('')}</div>${ids.length?sentenceCard(s,!done):`<div class="empty">추가 문장을 찾을 수 없어. JSON 데이터를 확장해 줘.</div>`}${done?`<div class="notice">✓ 이 문장은 학습 완료됐어. 신규 추천에서 제외돼.</div>`:''}<div class="button-row" style="margin-top:18px"><button class="btn" data-act="prev-sentence" ${idx===0?'disabled':''}>← 이전 문장</button><button class="btn" data-act="next-sentence" ${idx===ids.length-1?'disabled':''}>다음 문장 →</button></div></section><aside class="panel"><h2 class="panel-title">현재 차시 진행 상태</h2><div class="segment-header"><strong>신규 문장</strong><span class="count">${progress.newDone}/5</span></div>${progressBar(progress.newDone,5)}<div class="divider"></div><h2 class="panel-title">필수 복습</h2>${dueReviews(profile).filter(r=>r.ids.length).map(r=>{const finished=r.ids.filter(id=>profile.reviewedKeys.includes(reviewKey(profile.currentSession,r.offset,id))).length;return `<div class="schedule-line"><span>${r.offset}일 복습 <span class="small">· ${r.sourceSession}차시</span></span><button class="btn" data-act="nav" data-val="review${r.offset}">${finished}/${r.ids.length} →</button></div>`}).join('')||`<p class="info-small">아직 복습 대상이 없어. 신규 문장 5개를 완료하면 다음 차시로 이동해.</p>`}<div class="notice">차시는 날짜가 아니라 학습 횟수 기준이야. 복습과 새 문장 5개를 모두 끝내야 자동으로 다음 차시가 열려.</div></aside></div>`}
function reviewRows(offset){const info=dueReviews(profile).find(r=>r.offset===offset);return info?info.ids:[]}
function renderReview(offset){const ids=reviewRows(offset),done=ids.filter(id=>profile.reviewedKeys.includes(reviewKey(profile.currentSession,offset,id)));const pending=ids.filter(id=>!profile.reviewedKeys.includes(reviewKey(profile.currentSession,offset,id)));ui.reviewIndex=Math.min(ui.reviewIndex,Math.max(0,pending.length-1));const id=pending[ui.reviewIndex],s=sentenceMap.get(id);const listening=[3,20].includes(offset);return heading('REVIEW SESSION',`${offset}일 복습`,`${offset}차시 전 학습한 문장 ${ids.length}개 · 실제 복습 기준은 날짜가 아닌 차시야.`)+`<div class="split"><section class="panel"><div class="segment-header"><strong>${listening?'YouGlish 원어민 듣기':'상황 기반 영작'}</strong><span class="count">${done.length}/${ids.length} 완료</span></div>${progressBar(done.length,ids.length)}${!ids.length?`<div class="empty"><div class="empty-icon">✓</div><strong>아직 이 단계의 복습 대상이 없어.</strong>${offset}차시 후부터 복습이 생겨.</div>`:!pending.length?`<div class="empty"><div class="empty-icon">✓</div><strong>복습 완료!</strong>모든 문장을 확인했어. 새 차시 메뉴에서 진행 상태를 확인해 봐.</div>`:!s?`<div class="notice">문장 ID가 현재 JSON에 없어 복구가 필요해: ${esc(id)}</div>`:listening?`<div class="overline">문장 ${ids.length-pending.length+1} / ${ids.length}</div><div class="lesson-expression">${esc(s.text)}</div><p class="translation">${esc(s.ko)}</p><div class="callout"><div class="callout-heading">YOUGLISH SEARCH QUERY</div><p>${esc(s.youglishQuery)}</p></div><p class="info-small">같은 핵심 구조의 다른 예문을 들어도 좋아. 받아쓰기나 빈칸 문제 없이 듣기만 진행해.</p><div class="button-row"><button class="btn soft" data-act="youglish" data-query="${esc(s.youglishQuery)}">▶ 원어민 듣기</button><a class="btn" href="${esc(buildYouglishUrl(s.youglishQuery))}" target="_blank" rel="noopener noreferrer">↗ YouGlish</a></div><div class="divider"></div><button class="btn primary" data-act="complete-review" data-id="${esc(s.id)}" data-offset="${offset}">듣기 완료 →</button>`:`<div class="review-card-index">문장 ${ids.length-pending.length+1} / ${ids.length}</div><p class="review-topic">${esc(s.reviewPrompts?.[String(offset)]?.situationKo||'학습한 문장 구조를 사용해 새로운 상황을 영어로 표현해 보세요.')}</p><label class="label" for="reviewAnswer">나의 영어 문장</label><textarea class="field" id="reviewAnswer" placeholder="상황에 맞는 문장을 작성해 보세요.">${esc(ui.reviewDraft)}</textarea><div class="button-row" style="margin-top:13px"><button class="btn soft" data-act="show-model">모범 답안 ${ui.showModel?'숨기기':'보기'}</button></div>${ui.showModel?`<div class="model"><div class="overline">MODEL ANSWER · 정답은 하나만 있는 게 아니야</div>${(s.reviewPrompts?.[String(offset)]?.modelAnswers||[s.text]).map(a=>`<div><strong>${esc(a)}</strong></div>`).join('')}<div class="info-small">의미가 자연스럽게 전달되는지 스스로 판단해. 목표 표현이 활용됐는지도 확인해 봐.</div></div><button class="btn primary" data-act="complete-review" data-id="${esc(s.id)}" data-offset="${offset}">비교 확인 완료 →</button>`:''}`}<div class="notice">평가 점수는 없어. 학습자가 직접 판단한 뒤 확인을 완료하면 다음 차시 진행 조건에 반영돼.</div></section><aside class="panel"><h2 class="panel-title">복습의 목적</h2><p class="info-small">${listening?'익숙한 패턴을 실제 원어민의 다른 발화 속에서도 알아듣는 연습이야.':'외웠던 문장을 재현하는 데서 나아가, 새로운 상황에 맞춰 구조를 활용하는 연습이야.'}</p><div class="divider"></div><div class="segment-header"><strong>남은 문장</strong><span class="count">${pending.length}개</span></div><div class="pill-row">${ids.map((id,i)=>`<span class="chip ${done.includes(id)?'green':''}">${i+1}${done.includes(id)?' ✓':''}</span>`).join('')}</div></aside></div>`}
function renderCollocation(){const edges=collocations.connections.filter(e=>e.from===ui.searchPhrase),left=edges.filter(e=>e.direction==='left').sort((a,b)=>a.priority-b.priority),right=edges.filter(e=>e.direction==='right').sort((a,b)=>a.priority-b.priority),def=collocations.definitions.find(d=>d.phrase===ui.searchPhrase),starred=profile.starredCollocationPhrases.includes(ui.searchPhrase);return heading('COLLOCATION EXPLORER','단어의 연결을 탐색해 봐','앞에 오는 단어는 왼쪽, 뒤에 오는 단어는 오른쪽에 표시해. 클릭하면 표현을 계속 확장할 수 있어.')+`<div class="search-row"><input id="collocationInput" class="field" placeholder="예: responsibility, take, decision" value="${esc(ui.searchPhrase)}" list="phrase-options"/><datalist id="phrase-options">${collocations.phrases.map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist><button class="btn primary" data-act="search-collocation">탐색</button></div><div class="split"><section class="panel graph-panel"><div class="segment-header" style="padding:10px 8px"><strong>${esc(ui.searchPhrase)}</strong><span class="chip">${cloudMode?'Supabase 연결 데이터':'시범 연결 데이터'}</span></div>${collocationGraph(left,right,ui.searchPhrase)}${ui.collocationLoading?'<p class="info-small">Supabase에서 연결 정보를 가져오는 중...</p>':''}${ui.collocationError?`<p class="notice">${esc(ui.collocationError)}</p>`:''}<div class="graph-axis"><span>← 앞에 연결되는 단어</span><span>뒤에 연결되는 단어 →</span></div><p class="graph-note">점과 선의 강조는 편집 우선순위야. 코퍼스 검증 전에는 실제 확률이나 빈도를 의미하지 않아.</p><div class="divider"></div><div class="segment-header"><strong>연결 후보</strong><span class="count">총 ${edges.length}개</span></div><div class="pill-row">${edges.map(e=>`<button class="btn" data-act="expand-phrase" data-val="${esc(e.to)}">${e.direction==='left'?'← ':'→ '}${esc(e.word)}</button>`).join('')||'<span class="muted small">이 표현에서 더 확장할 수 있는 후보가 없어.</span>'}</div></section><aside class="panel"><div class="overline">CURRENT EXPRESSION</div><div class="definition-title">${esc(ui.searchPhrase)}</div>${def?`<div class="chip green">완성된 학습 표현</div>${scoreBoxes(def)}<div class="callout"><div class="callout-heading">ENGLISH DEFINITION</div><p>${esc(def.en)}</p></div><h3 class="panel-title" style="margin-top:20px">한국어 의미</h3><p class="translation">${esc(def.ko)}</p><h3 class="panel-title" style="margin-top:20px">Examples</h3>${(def.examples||[]).map(([en,ko])=>`<div class="example">${esc(en)}<em>${esc(ko)}</em></div>`).join('')}<div class="divider"></div><button class="btn ${starred?'soft':'primary'}" data-act="star-collocation" data-val="${esc(ui.searchPhrase)}">${starred?'★ 학습장 별표 해제':'☆ 학습장에 별표 저장'}</button>`:`<p class="info-small">아직 학습용 영영 정의와 예문이 등록되지 않은 탐색 중간 단계야. 연결을 선택해 표현을 완성해 봐.</p>`}<div class="divider"></div><button class="btn" data-act="reset-collocation">처음으로 돌아가기</button></aside></div>`}
function collocationGraph(left,right,term){const cx=360,cy=190,radius=183;const nodes=[...left.map((e,i)=>({e,i,total:left.length,side:'left'})),...right.map((e,i)=>({e,i,total:right.length,side:'right'}))];const angleFor=(i,side)=>{let step=i===0?0:Math.ceil(i/2)*28*(i%2===1?1:-1);step=Math.max(-58,Math.min(58,step));return (side==='left'?180:0)+step};const lines=nodes.map(({e,i,side})=>{const rad=angleFor(i,side)*Math.PI/180,x=cx+radius*Math.cos(rad),y=cy-radius*Math.sin(rad),o=Math.max(.23,.72-i*.13);return `<line class="graph-line" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke-width="${Math.max(1.5,5-i)}" opacity="${o}"/>`}).join('');const labels=nodes.map(({e,i,side})=>{const rad=angleFor(i,side)*Math.PI/180,x=cx+radius*Math.cos(rad),y=cy-radius*Math.sin(rad),o=Math.max(.30,.75-i*.1);return `<g class="graph-label" data-act="expand-phrase" data-val="${esc(e.to)}" role="button" tabindex="0" aria-label="${esc(e.to)}로 확장"><rect x="${(x-64).toFixed(1)}" y="${(y-18).toFixed(1)}" width="128" height="36" rx="18" fill="${side==='left'?'#2563eb':'#0f766e'}" opacity="${o}"/><text x="${x.toFixed(1)}" y="${(y+5).toFixed(1)}" fill="#ffffff" font-size="${e.word.length>14?10:13}" text-anchor="middle">${esc(e.word)}</text></g>`}).join('');return `<svg class="graph" viewBox="0 0 720 380" role="img" aria-label="${esc(term)}의 앞뒤 단어 연결 그래프"><rect class="graph-bg" x="0" y="0" width="720" height="380" rx="18"/>${lines}<rect class="graph-center" x="265" y="164" width="190" height="52" rx="26"/><text class="graph-centertext" x="360" y="195" text-anchor="middle" font-size="${term.length>20?14:19}">${esc(term)}</text>${labels}</svg>`}
function renderNotebook(kind){const sentenceKind=kind==='sentences',ids=sentenceKind?profile.starredSentenceIds:profile.starredCollocationPhrases;return heading('PERSONAL NOTEBOOK',sentenceKind?'학습장 · 문장':'학습장 · Collocation','학습 중 직접 별표를 누른 표현만 여기에 보여줘. 전체 학습 진도는 별도로 관리돼.')+`<section class="panel"><div class="notebook-head"><h2 class="panel-title" style="margin:0">별표한 ${sentenceKind?'문장':'표현'}</h2><span class="badge-count">${ids.length}개</span></div>${!ids.length?`<div class="empty"><div class="empty-icon">☆</div><strong>아직 별표한 표현이 없어.</strong>학습 화면에서 마음에 드는 문장이나 표현에 별표를 눌러봐.</div>`:ids.map(id=>{const s=sentenceKind?sentenceMap.get(id):collocations.definitions.find(d=>d.phrase===id);return `<div class="notebook-card"><div style="min-width:0;flex:1"><div class="notebook-text">${esc(sentenceKind?(s?.text||id):id)}</div><div class="notebook-translation">${esc(sentenceKind?(s?.ko||'현재 JSON에서 찾을 수 없는 문장이야.'):(s?.ko||''))}</div>${s?`<div class="notebook-score">난이도 ${s.difficulty} · 실용성 ${s.practicality}</div>`:''}</div><button class="star active" aria-label="별표 해제" data-act="${sentenceKind?'star-sentence':'star-collocation'}" data-${sentenceKind?'id':'val'}="${esc(id)}">★</button></div>`}).join('')}</section>`}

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
  return `<aside class="panel news-dictionary" aria-live="polite"><div class="overline">DICTIONARY · 학습 도구</div>
  <h2 class="panel-title">단어 뜻·용법</h2><p class="info-small">본문에서 단어를 선택하거나 아래에 직접 입력해. 조회만으로는 암기노트에 저장되지 않아.</p>
  <form id="news-word-form" class="news-word-form"><input id="news-word-input" class="field" name="word" autocomplete="off" placeholder="예: agreement" value="${esc(news.word)}" aria-label="찾을 영어 단어"/><button class="btn primary" type="submit">검색</button></form>
  ${news.dictionaryLoading?'<div class="notice">사전에서 뜻을 찾는 중...</div>':''}
  ${news.dictError?`<div class="notice">${esc(news.dictError)}</div>`:''}
  ${!news.senses.length&&!news.dictionaryLoading?'<p class="info-small">영어 단어를 선택하면 여러 의미와 예문을 볼 수 있어.</p>':''}
  ${news.senses.length?`<h3 class="definition-title">${esc(news.word)}</h3><p class="info-small">${news.fromSample?'직접 작성된 예시의 문맥 단어 일치도를 기준으로 정렬한 후보야. 정확도 점수는 아니야.':'독립 사전의 뜻풀이 순서야. Guardian 기사 문맥 자동 분석은 사용하지 않아.'}</p>
  <div class="news-sense-list">${news.senses.slice(0,6).map((sense,i)=>`<button class="news-sense ${i===news.senseIndex?'active':''}" data-act="news-sense" data-val="${i}"><span class="news-small">${esc(sense.partOfSpeech||'word')}</span><span>${esc(sense.definition)}</span>${sense.example?`<em>${esc(sense.example)}</em>`:''}</button>`).join('')}</div>
  ${news.collocations.length?`<div class="divider"></div><div class="callout-heading">DATABASE COLLOCATIONS</div><div class="pill-row">${news.collocations.map(item=>`<button class="chip" data-act="news-to-collocation" data-val="${esc(item.to)}">${esc(item.to)}</button>`).join('')}</div>`:''}
  <button class="btn ${starred?'soft':'primary'}" data-act="news-note-toggle">${starred?'★ 암기노트에서 제거':'☆ 이 의미를 암기노트에 저장'}</button>
  <p class="news-small">사전: <a href="https://dictionaryapi.dev/" target="_blank" rel="noopener noreferrer">Free Dictionary API</a> · <a href="${esc(selected?.dictionaryUrl||'https://en.wiktionary.org/') }" target="_blank" rel="noopener noreferrer">Wiktionary 원문</a> (CC BY-SA)</p>`:''}
  </aside>`;
}
function renderNews(){
  const windowInfo=news.window||seoulPublicationWindow();
  const selected=news.articles.find(a=>a.id===news.currentId);
  const openSource=selected?.webUrl?.startsWith('https://www.theguardian.com/')?selected.webUrl:'';
  const sourceLink=openSource?`<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(openSource)}">↗ Guardian 원문 보기</a>`:'';
  return heading('GUARDIAN READER','실제 기사로 영어 읽기',`방문일 ${windowInfo.day}(한국시간) 기준, 전날 ${windowInfo.previousDay}까지 게시된 최신 5편을 선택해. 선택된 목록은 오늘 이 브라우저에서 고정돼.`)+
  `<div class="news-intro notice">기사 목록은 Guardian Content API에서 불러오며, API 키는 서버에만 보관해. Developer API 조건에 따라 원문을 표시하고 출처·광고·임베드 요소를 보존해. <strong>기사 문맥 자동 분석은 사용하지 않아.</strong> 선택한 단어 한 개만 독립 사전에서 조회하고, 원문은 저장하지 않아.</div>
  <div class="news-layout"><section class="panel"><div class="segment-header"><strong>고정 기사 목록</strong><span class="chip">${windowInfo.previousDay} 기준</span></div>
  ${news.loading?'<p class="info-small">기사 목록을 확인하고 있어...</p>':''}
  ${news.error?`<p class="notice">${esc(news.error)}</p>`:''}
  ${news.articles.map(newsCard).join('')||'<p class="info-small">기사 목록이 아직 없어. Guardian API 키와 Edge Function 배포가 필요해.</p>'}
  <div class="divider"></div><button class="btn" data-act="news-reload">↻ 기사 목록 다시 확인</button></section>
  <section class="panel news-reading"><div class="overline">ARTICLE READER</div>
  ${selected?`<h2 class="news-headline">${esc(selected.webTitle)}</h2><p class="news-small">${esc(selected.byline||'The Guardian')} · ${esc(selected.sectionName||'News')}</p>
  ${news.article?.id===selected.id&&news.article?.bodyHtml&&news.article?.fullTextApproved&&Date.now()-news.articleLoadedAt<23*60*60*1000?`<p class="news-small">Guardian 제공 원문 · 광고·임베드·정정 안내 보존 · 기사 본문 미저장 · 단어를 더블클릭하면 사전에서 찾아볼 수 있어.</p><iframe class="news-article-frame" id="news-article-frame" title="Guardian 기사 원문" data-article-id="${esc(selected.id)}" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" srcdoc="${esc(buildGuardianArticleDocument(news.article.bodyHtml,news.readerScroll))}"></iframe>`:
  `<div class="news-permission"><strong>${news.articleLoading?'기사 원문을 불러오는 중...':news.error?'기사를 표시할 수 없어.':news.fullTextApproved?'현재 기사에 표시할 본문이 없어.':'Guardian 기사 본문 표시가 아직 설정되지 않았어.'}</strong><p>${news.articleLoading?'원문을 불러오는 동안 Guardian에서 제공한 출처·광고 요소를 그대로 보존해.':news.fullTextApproved?'Guardian에서 본문을 제공하지 않는 경우 원문 링크로 읽을 수 있어.':'Guardian Developer 라이선스 조건에 따라 게시 설정을 활성화해야 해.'}</p>${sourceLink}</div>`}
  <div class="news-brand"><a href="https://www.theguardian.com/" target="_blank" rel="noopener noreferrer"><img src="https://static.guim.co.uk/sys-images/Guardian/Pix/pictures/2010/03/01/poweredbyguardianBLACK.png" alt="Powered by The Guardian"/></a><span>© Guardian News & Media Limited · <a href="${esc(openSource)}" target="_blank" rel="noopener noreferrer">원문 링크</a></span></div>`:
  `<p class="info-small">왼쪽에서 기사를 선택하면 기사 정보가 표시돼.</p>`}
  <div class="divider"></div><div class="callout-heading">사전 기능 연습 (원문 기사가 아닌 자체 작성 예시)</div>
  <p class="news-sample" id="news-sample">${esc(readerSample)}</p><p class="news-small">위 예시에서 단어를 드래그하거나 더블클릭해 봐. 이 예시에는 문맥 기반 자동 의미 순위 기능이 적용돼.</p>
  </section>${renderNewsDictionary()}</div>`;
}
function renderNewsNotebook(){
  ensureNewsNotes();const items=profile.starredNewsWords;
  return heading('PERSONAL NOTEBOOK','학습장 · 뉴스 단어','직접 선택해서 저장한 단어의 뜻만 기록돼. Guardian 기사 본문은 저장하지 않아.')+
  `<section class="panel"><div class="notebook-head"><h2 class="panel-title">뉴스 단어 암기노트</h2><span class="badge-count">${items.length}개</span></div>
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
    if(!news.articles.some(a=>a.id===news.currentId))news.currentId=news.articles[0]?.id||'';
    news.article=null;
    if(news.currentId)void selectNewsArticle(news.currentId);
  }catch(err){news.error=err.message||'뉴스를 불러오지 못했어.'}
  news.loading=false;render();
}
async function selectNewsArticle(id){
  news.currentId=id;news.article=null;news.readerScroll=0;news.articleLoadedAt=0;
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
function render(){if(!ui.loaded)return;if(!profile){renderAuth();return}ensureNewsNotes();const wasAssigned=Boolean(profile.assignments[String(profile.currentSession)]);ensureAssignment(profile,sentences);if(!wasAssigned)saveProfile();let content;if(ui.page==='learn')content=renderLearn();else if(ui.page.startsWith('review'))content=renderReview(Number(ui.page.replace('review','')));else if(ui.page==='collocation')content=renderCollocation();else if(ui.page==='news')content=renderNews();else if(ui.page==='notebookNews')content=renderNewsNotebook();else content=renderNotebook(ui.page==='notebookSentences'?'sentences':'collocations');app.innerHTML=shell(content)}
function resetReviewView(){ui.reviewIndex=0;ui.showModel=false;ui.reviewDraft=''}
function commitAndAdvance(){const was=profile.currentSession;const advanced=advanceIfComplete(profile,sentences);if(advanced){ui.page='learn';ui.selectedIndex=0;resetReviewView();flash(`${was}차시 완료! ${profile.currentSession}차시가 열렸어.`)}saveProfile();render()}
async function doSignup(form){
  const name=String(new FormData(form).get('name')||'').trim().replace(/\s+/g,' ');
  if(!validName(name)){ui.error='이름을 1~60자로 입력해 줘.';renderAuth();return}
  if(ui.authBusy)return;
  ui.authBusy=true;ui.error='';renderAuth();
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
    ui.error='';flash(`${name}님, 학습을 시작해 보자!`);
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
app.addEventListener('click',evt=>{const btn=evt.target.closest('[data-act]');if(!btn)return;const {act,val,id,offset,query}=btn.dataset;
  if(act==='auth-mode'){ui.authMode=val;ui.error='';renderAuth();return}
  if(act==='nav'){ui.page=val;ui.menuOpen=false;resetReviewView();if(val==='collocation')void setCollocation(ui.searchPhrase);else if(val==='news')void loadNews();else render();return}
  if(act==='toggle-menu'){ui.menuOpen=!ui.menuOpen;render();return}
  if(act==='logout'){if(syncController)void syncController.flush();profile=null;syncController=null;localStorage.removeItem(activeKey);localStorage.removeItem('epl_cloud_name_v1');ui.menuOpen=false;ui.authMode='login';render();return}
  if(act==='select-sentence'){ui.selectedIndex=Number(val);render();return}
  if(act==='prev-sentence'){ui.selectedIndex=Math.max(0,ui.selectedIndex-1);render();return}
  if(act==='next-sentence'){ui.selectedIndex=Math.min(4,ui.selectedIndex+1);render();return}
  if(act==='complete-new'){addUnique(profile.completedSentenceIds,id);const ids=profile.assignments[String(profile.currentSession)];const next=ids.findIndex(x=>!profile.completedSentenceIds.includes(x));if(next>=0)ui.selectedIndex=next;commitAndAdvance();return}
  if(act==='complete-review'){addUnique(profile.reviewedKeys,reviewKey(profile.currentSession,Number(offset),id));resetReviewView();commitAndAdvance();return}
  if(act==='star-sentence'){toggle(profile.starredSentenceIds,id);saveProfile();render();return}
  if(act==='star-collocation'){toggle(profile.starredCollocationPhrases,val);saveProfile();render();return}
  if(act==='show-model'){const t=$('#reviewAnswer');if(t)ui.reviewDraft=t.value;ui.showModel=!ui.showModel;render();return}
  if(act==='search-collocation'){const term=($('#collocationInput')?.value||'').trim().toLowerCase();if(!term)return;void setCollocation(term);return}
  if(act==='expand-phrase'){void setCollocation(val);return}
  if(act==='reset-collocation'){void setCollocation('responsibility');return}
  if(act==='retry-sync'){syncController?.retry();render();return}
  if(act==='news-reload'){void loadNews(true);return}
  if(act==='news-select'){void selectNewsArticle(val);return}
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
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#modal-root').innerHTML)closeModal()});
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
