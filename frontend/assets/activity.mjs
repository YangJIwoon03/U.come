/** Activity chronology is additive to the existing user_snapshots.profile JSON.
 * No existing assignment, progress, starred item or saved notebook field is changed.
 */
import {dueReviews,reviewKey} from './core.mjs';

export function seoulDate(now=new Date()){
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now).replaceAll('. ','-').replace('.','');
}
function dateKey(now=new Date()){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
  return p.year+'-'+p.month+'-'+p.day;
}
export function activityLog(profile){
  return profile?.activityLog && typeof profile.activityLog==='object' && !Array.isArray(profile.activityLog) ? profile.activityLog : {};
}
export function recordActivity(profile, kind, value, now=new Date()){
  if(!['sentenceSessions','reviewSessions','articleIds'].includes(kind))throw new Error('Invalid activity kind');
  const day=dateKey(now);
  if(!profile.activityLog || typeof profile.activityLog!=='object'||Array.isArray(profile.activityLog))profile.activityLog={};
  const entry=profile.activityLog[day] || {};
  if(!Array.isArray(entry[kind]))entry[kind]=[];
  const item=String(value);
  if(entry[kind].includes(item))return false;
  entry[kind].push(item);
  profile.activityLog[day]=entry;
  return true;
}
export function dailyActivity(profile,day){
  const d=activityLog(profile)[day]||{};
  return {sentenceSessions:[...new Set(d.sentenceSessions||[])],reviewSessions:[...new Set(d.reviewSessions||[])],articleIds:[...new Set(d.articleIds||[])]};
}
export function reviewQueue(profile){
  const groups=dueReviews(profile).filter(g=>g.ids.length);
  const all=groups.flatMap(g=>g.ids.map(id=>({id,offset:g.offset,sourceSession:g.sourceSession,key:reviewKey(profile.currentSession,g.offset,id)})));
  const done=new Set(profile.reviewedKeys||[]);
  const pending=all.filter(item=>!done.has(item.key));
  return {all,pending,done:all.length-pending.length,total:all.length};
}
export function calendarMonth(year,month){
  const first=new Date(Date.UTC(year,month-1,1));
  const last=new Date(Date.UTC(year,month,0)).getUTCDate();
  return {year,month,blank:(first.getUTCDay()+6)%7,days:Array.from({length:last},(_,i)=>i+1)};
}
export function todayInSeoul(now=new Date()){return dateKey(now)}
