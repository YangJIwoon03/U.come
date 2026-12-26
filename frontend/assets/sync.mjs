/** Optimistic cloud sync: serializes writes and detects concurrent edits. */
export function createSyncController({save,revision,onStatus=()=>{},delay=300}) {
  let currentRevision=revision;
  let pending=null, active=null, timer=null, blocked=false, status='saved';
  const clone=obj=>JSON.parse(JSON.stringify(obj));
  const setStatus=s=>{status=s;onStatus(s)};
  const schedule=()=>{if(timer)clearTimeout(timer);timer=setTimeout(()=>{timer=null;void flush()},delay)};
  async function flush(){
    if(timer){clearTimeout(timer);timer=null}
    if(active){await active;return flush()}
    if(blocked||!pending)return;
    const candidate=pending;
    pending=null;
    setStatus('saving');
    active=(async()=>{
      try{
        const response=await save(candidate,currentRevision);
        if(!Number.isSafeInteger(response.revision))throw new Error('서버가 저장 버전을 반환하지 않았습니다.');
        currentRevision=response.revision;
        setStatus(pending?'pending':'saved');
      }catch(e){
        // Any newer edit stays ahead of the failed request.
        if(!pending)pending=candidate;
        if(e.status===409||e.code==='conflict'){blocked=true;setStatus('conflict')}
        else setStatus('error');
      }
    })();
    await active;active=null;
    if(pending&&!blocked&&['pending','saved'].includes(status))return flush();
  }
  function queue(profile){
    if(blocked)return;
    pending=clone(profile);
    setStatus('pending');
    schedule();
  }
  function retry(){if(blocked||!pending)return;setStatus('pending');schedule()}
  return {queue,flush,retry,revision:()=>currentRevision,blocked:()=>blocked,status:()=>status};
}
