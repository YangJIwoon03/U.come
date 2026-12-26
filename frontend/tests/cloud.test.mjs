import assert from 'node:assert/strict';
import test from 'node:test';
import {createRemoteRepository,RemoteError} from '../assets/remote.mjs';
import {createSyncController} from '../assets/sync.mjs';
const cfg={supabaseUrl:'https://demo.supabase.co',publishableKey:'sb_publishable_test'};
test('remote sends only public key; dispatches JSON requests',async()=>{
  const calls=[];
  const repo=createRemoteRepository(cfg,async(url,args)=>{
    calls.push({url,args});return {ok:true,json:async()=>({profile:{id:'id'},revision:1})}
  });
  await repo.login('test');
  assert.equal(calls[0].url,'https://demo.supabase.co/functions/v1/study-api');
  assert.equal(calls[0].args.headers.apikey,'sb_publishable_test');
  assert.equal(JSON.parse(calls[0].args.body).action,'login');
  assert.equal(JSON.parse(calls[0].args.body).name,'test');
  assert.equal('Authorization' in calls[0].args.headers,false);
});
test('remote maps version conflicts to typed error',async()=>{
 const repo=createRemoteRepository(cfg,async()=>({ok:false,status:409,json:async()=>({code:'conflict',error:'different version'})}));
 await assert.rejects(()=>repo.login('test'),err=>err instanceof RemoteError&&err.code==='conflict'&&err.status===409);
});
test('sync serializes saves and keeps newest pending edit',async()=>{
 const writes=[];
 let release;
 const ctrl=createSyncController({revision:1,delay:1000,save:async(p,revision)=>{
    writes.push([p.val,revision]);
    if(p.val===1)await new Promise(r=>release=r);
    return {revision:revision+1};
 }});
 ctrl.queue({val:1});
 const flushing=ctrl.flush();
 await new Promise(r=>setTimeout(r,0));
 ctrl.queue({val:2});
 release();
 await flushing;
 assert.deepEqual(writes,[[1,1],[2,2]]);
 assert.equal(ctrl.revision(),3);
});
test('sync detects concurrent revisions and refuses overwrite',async()=>{
 const states=[];
 let attempts=0;
 const ctrl=createSyncController({revision:4,delay:1000,onStatus:s=>states.push(s),save:async()=>{
 attempts++;throw new RemoteError('conflict',409,'conflict');
 }});
 ctrl.queue({val:1});await ctrl.flush();
 assert.equal(ctrl.blocked(),true);
 ctrl.queue({val:2});await ctrl.flush();
 assert.equal(attempts,1);
 assert.ok(states.includes('conflict'));
});
test('transient failure can retry unchanged data',async()=>{
 let attempts=0;
 const ctrl=createSyncController({revision:1,delay:1000,save:async()=>{
  if(++attempts===1)throw new RemoteError('network');return {revision:2};
 }});
 ctrl.queue({val:1});await ctrl.flush();assert.equal(ctrl.status(),'error');
 ctrl.retry();await ctrl.flush();assert.equal(ctrl.status(),'saved');assert.equal(ctrl.revision(),2);
});
