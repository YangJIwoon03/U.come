/** Browser repository - sends ONLY a public key; privileged calls stay in Edge Functions. */
export class RemoteError extends Error {
  constructor(message, status=0, code='') {super(message);this.name='RemoteError';this.status=status;this.code=code;}
}
export function createRemoteRepository(config, fetcher=fetch) {
  const base=String(config.supabaseUrl||'').replace(/\/+$/,'');
  const key=String(config.publishableKey||'');
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base))throw new Error('올바른 Supabase 프로젝트 URL을 입력하세요.');
  if(!key)throw new Error('Supabase publishable 또는 anon key가 비어 있습니다.');
  const fn=config.apiFunction||'study-api';
  const endpoint=base+'/functions/v1/'+encodeURIComponent(fn);
  const call=async payload=>{
    let response;
    try {response=await fetcher(endpoint,{method:'POST',
      headers:{'Content-Type':'application/json','apikey':key},
      body:JSON.stringify(payload)});
    }catch(e){throw new RemoteError('Supabase 서버에 연결할 수 없습니다. 인터넷이나 API 배포 상태를 확인하세요.',0,'network')}
    let body={};
    try{body=await response.json()}catch{}
    if(!response.ok)throw new RemoteError(body.error||`서버 오류(${response.status})`,response.status,body.code||'');
    return body;
  };
  return {
    register:name=>call({action:'register',name}),
    login:name=>call({action:'login',name}),
    save:(name,profile,revision)=>call({action:'save',name,profile,revision}),
    collocation:phrase=>call({action:'collocation',phrase}),
    health:()=>call({action:'health'})
  };
}
