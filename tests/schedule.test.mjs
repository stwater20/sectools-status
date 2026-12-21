import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {scheduled,read,SITES,record} from '../monitor/worker.mjs';
import ui from '../web/logic.js';
test('a full cycle persists in SQLite, including late sources and blocked websites',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const env={HEALTH:{prepare:q=>({
    bind:(...params)=>({first:async key=>db.prepare(q).get(...params)?.[key]??null,run:async()=>db.prepare(q).run(...params)}),
    run:async()=>db.prepare(q).run(),all:async()=>({results:db.prepare(q).all()})
  })}};
  const time=Math.floor(Date.now()/1000);
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.match(url,/^https:\/\/(?:[a-z0-9-]+\.)?sectools\.tw\//);
    assert.equal(opts.redirect,'manual');
    if(url.includes('/data/'))throw Error('offline');
    if(url.startsWith('https://www.'))return new Response(null,{status:301,headers:{Location:'https://sectools.tw/'}});
    if(url.startsWith('https://rail-api.'))return Response.json({ok:true,configured:true});
    if(url.startsWith('https://train.'))return new Response(null,{status:403,headers:{'cf-mitigated':'challenge'}});
    return new Response(null,{headers:{'content-type':'text/html;charset=UTF-8'}});
  });
  for(let i=0;i<5;i++)await scheduled({scheduledTime:i*60000},env);
  const called=fetch.mock.callCount();
  assert.equal(called,SITES.length+3);
  await scheduled({scheduledTime:0},env);
  assert.equal(fetch.mock.callCount(),called);
  const response=await read(new Request('https://example.org/v1/summary'),env,{});
  const doc=await response.json();
  assert.equal(doc.batches.length,5);
  const view=ui.normalize(doc,SITES.map(id=>({id,name:id})),time+60);
  assert.equal(view.unknown,1);assert.equal(view.up,SITES.length-1);
  assert.equal(view.feeds.filter(f=>f.missing).length,3);assert.equal(fetch.mock.callCount(),called);
  assert.equal(ui.normalize(doc,SITES.map(id=>({id})),time+1800).unknown,SITES.length);
});
test('90 observed days remain bounded even with many transitions',()=>{
  let s;const start=Date.parse('2026-01-01T00:00:00+08:00')/1000;
  for(let i=0;i<92*288;i++)s=record(s,i%4<2?1:0,start+i*300);
  assert.equal(s.daily.length,90);assert.equal(s.recent.length,24);assert.equal(s.events.length,50);
  assert.ok(JSON.stringify(s).length<6400);
  const report=ui.stats([{log:s}],30,s.at);
  assert.equal(report.observed,30);
  assert.equal(report.value,'50.00%');
});

test('two hour chart leaves holes where there are no observations and expires old records',()=>{
  const start=10000;
  const r=record(record(null,0,start),1,start+600);
  const slots=ui.recentSlots(r,start+610);
  assert.deepEqual(slots.slice(-3),[[start,0],null,[start+600,1]]);
  assert.equal(ui.recentSlots(r,start+1020)[23],null);
  assert.equal(ui.recentSlots(r,start+8000).filter(Boolean).length,0);
  assert.equal(ui.recentSlots(undefined,start+700).length,24);
});
