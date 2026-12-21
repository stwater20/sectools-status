import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SITES,PARTS,record,check,feed,sample,day,scheduled,read} from '../monitor/worker.mjs';
import UI from '../web/logic.js';
const now=1797818400;
const inventory=JSON.parse(readFileSync('web/catalog.js','utf8').split(' = ')[1].trim().slice(0,-1));
test('all inventory entries match static names and fit five batches',()=>{
  assert.deepEqual(SITES,inventory.services.map(s=>s.id));
  assert.equal(SITES.length,new Set(SITES).size);
  for(const id of SITES)assert.match(id,/^[a-z0-9-]+$/);
  assert.equal(PARTS.length,SITES.length);
  assert.match(PARTS,/^[0-4]+$/);
  for(let n=0;n<5;n++)assert.ok(SITES.filter((_,i)=>Number(PARTS[i])===n).length+4<50);
});
test('only consecutive time-bounded failures confirm an incident',()=>{
  let r=record(null,1,now);
  assert.equal(r.state,'check');
  r=record(r,1,now+1000);
  assert.equal(r.events.length,0);
  r=record(r,1,now+1300);
  assert.deepEqual(r.events,[[now+1000,0]]);
  r=record(r,2,now+1600);
  assert.equal(r.state,'unknown');
  r=record(r,0,now+1900);
  assert.equal(r.events[0][1],now+1900);
  assert.equal(r.state,'up');
  assert.equal(record(r,1,now).state,'up');
});
test('Taiwan day rolls over at 16 UTC and history is bounded',()=>{
  const t=Date.parse('2026-02-01T15:59:59Z')/1000;
  assert.equal(day(t)+1,day(t+1));
  let row;
  for(let i=0;i<102;i++)row=record(row,0,now+i*86400);
  assert.equal(row.daily.length,90);
  assert.equal(row.recent.length,1);
});
test('no samples invented for historical gaps or blocked checks',()=>{
  const r=record(record(record(null,2,now),1,now+100),0,now+200);
  const st=UI.stats([{log:r}],90,now+201);
  assert.equal(st.value,'50.00%');assert.equal(st.observed,1);assert.equal(st.blocked,1);
  assert.equal(st.days[0].status,'unknown');
  assert.equal(UI.stats([],30,now).value,'—');
});
test('source failure and stale responses do not change website status',()=>{
  const doc={updated:now,count:5,sources:Array.from({length:21},(_,i)=>['s'+i,'來源 '+i,i!==0,i===1?now-13*3600:now,3])};
  const p=feed('news',doc,now);
  assert.equal(p.sources[0].state,1);assert.equal(p.sources[1].state,2);assert.equal(p.ok,false);
  assert.throws(()=>feed('news',{...doc,sources:[]},now));
  const r=record(null,0,now),raw={schema:1,batches:[{part:0,at:now,sites:{root:r},pipeline:{...p,reachable:true,log:record(null,1,now,true)}}]};
  const u=UI.normalize(raw,[{id:'root',name:'首頁'}],now);
  assert.equal(u.feeds[0].good,19);assert.equal(u.up,1);assert.equal(u.events[0].feed,true);
  const stale=UI.normalize(raw,[{id:'root',name:'首頁'}],now+3600);
  assert.equal(stale.unknown,1);assert.equal(stale.good,0);
});
test('read requests never instruct a probe, write, or fetch a user URL',async t=>{
  t.mock.method(globalThis,'fetch',()=>{throw Error('No remote fetch')});
  const q=[],env={HEALTH:{prepare(sql){q.push(sql);return {all:async()=>({results:[]})}}}};
  const base='https://example.org/v1/summary';
  for(const [url,method] of [[base+'?url=https://example.org','GET'],[base,'POST'],[base+'/other','GET']]){
    assert.equal((await read(new Request(url,{method}),env,{})).status,404);
  }
  assert.equal(q.length,0);
  const r=await read(new Request(base),env,{});
  assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://status.sectools.tw');
  assert.deepEqual(await r.json(),{schema:1,batches:[]});
  assert.equal(q.length,1);assert.match(q[0],/^SELECT /);
  assert.equal(fetch.mock.callCount(),0);
});
test('only expected site responses and redirects count as healthy',async t=>{
  let status=200,target='https://example.org/';
  t.mock.method(globalThis,'fetch',(url,opts)=>{
    assert.equal(opts.redirect,'manual');assert.equal(opts.method,'HEAD');
    return new Response(null,{status,headers:{Location:target,'Content-Type':'text/html'}});
  });
  assert.equal(await check('root'),0);
  status=302;assert.equal(await check('www'),1);target='https://sectools.tw/';assert.equal(await check('www'),0);
  status=403;assert.equal(await check('root'),2);
  status=504;assert.equal(await check('root'),1);
});
test('a scheduled minute updates exactly one partition',async t=>{
  t.mock.method(globalThis,'fetch',()=>new Response(null,{headers:{'Content-Type':'text/html'}}));
  const saved=[];
  const env={HEALTH:{prepare:sql=>({bind:(...args)=>({first:async()=>null,run:async()=>saved.push(args)})})}};
  await scheduled({scheduledTime:4*60000},env);
  assert.equal(saved.length,1);
  const [part,,payload]=saved[0];
  assert.equal(part,4);
  assert.deepEqual(Object.keys(JSON.parse(payload).sites).sort(),SITES.filter((_,i)=>Number(PARTS[i])===4).sort());
});
test('baseline is an observation of our own catalog without error bodies or credentials',()=>{
  const raw=JSON.parse(readFileSync('web/observation.json'));
  assert.equal(raw.batches.length,5);
  for(const b of raw.batches){
    for(const k of Object.keys(b.sites)){
      assert.ok(SITES.includes(k));
      assert.equal(Number(PARTS[SITES.indexOf(k)]),b.part,'changing a D1 partition loses history');
    }
  }
  assert.doesNotMatch(JSON.stringify(raw),/Bearer |https?:\/\/|<script|cookie|token=/i);
});
