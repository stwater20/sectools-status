import test from 'node:test';
import assert from 'node:assert/strict';
import Incident from '../web/incident.js';
import Monitor from '../web/logic.js';

const {report,csv,duration} = Incident;
const now = Date.parse('2026-10-10T03:20:00+08:00')/1000;
const today = Monitor.day(now);
const H = 3600;
const log = {
  at:now-60,
  daily:[[today-2,0,0,3],[today-1,12,1,0],[today,4,0,0]],
  recent:[[now-H,0],[now-2*H,2]]
};
const data = {
  sites:[{id:'news',name:'資安新聞',group:'資安與情資',log},{id:'root',name:'SecTools 主站',log}],
  feeds:[{id:'news',sources:[{title:'國際快訊'}],log}],
  events:[
    {id:'news',feed:true,start:now-95*86400,end:0,unknown:true},
    {id:'news',feed:false,start:now-4000,end:0},
    {id:'root',feed:false,start:now-2*H,end:now-H},
    {id:'news',feed:true,start:now-24*H-60,end:now-24*H+180},
    {id:'news',feed:false,start:now-24*H-3600,end:now-24*H}
  ]
};

test('includes carry-ins but does not count them as new, and uses the exact rolling 24-hour boundary',()=>{
  const {events,buckets} = report(data,now,{range:'24h'});
  assert.equal(events.length,4);
  assert.equal(events.filter(e=>e.carry).length,2);
  assert.equal(buckets.reduce((n,b)=>n+b.sites+b.feeds,0),2);
  assert.equal(buckets.at(-2).sampled,3);
  assert.equal(buckets.at(-3).sampled,0);
  assert.equal(buckets[0].sampled,0);
  assert.equal(buckets[0].from,now-24*H);
  assert.equal(buckets.at(-1).to,now);
});

test('Taipei calendar buckets distinguish zero events, missing days and blocked observations',()=>{
  const {events,buckets,start} = report(data,now,{range:'7',kind:'site',status:'active'});
  assert.equal(new Date(start*1000).toISOString(),'2026-10-03T16:00:00.000Z');
  assert.equal(events.length,1);
  assert.equal(buckets.length,7);
  assert.equal(buckets.at(-3).sampled,0);
  assert.equal(buckets.at(-2).sampled,2);
  assert.equal(buckets.at(-2).sites,0);
  assert.equal(buckets.at(-1).sites,1);
  const recent = report(data,now,{range:'7',anchor:buckets.at(-1).anchor});
  assert.deepEqual(recent.visible.map(e=>e.id),['news','root']);
  assert.equal(report(data,now,{range:'30'}).buckets.length,30);
  assert.equal(report(data,now).buckets.length,90);
});

test('searches URLs, names and feed sources separately from the website at the same host',()=>{
  assert.equal(report(data,now,{query:'https://news.sectools.tw/item?id=5'}).visible.length,4);
  assert.equal(report(data,now,{query:'https://sectools.tw/'}).visible.length,1);
  assert.equal(report(data,now,{query:'sectools.tw'}).visible.length,1);
  assert.equal(report(data,now,{query:'資安 NEWS',kind:'site'}).visible.length,2);
  assert.equal(report(data,now,{query:'國際 快訊',kind:'feed',status:'past'}).visible.length,1);
  assert.equal(report(data,now,{query:'國際快訊',kind:'site'}).sourceCount,0);
  assert.equal(report(data,now,{query:'完全不存在'}).visible.length,0);
});

test('active duration stops at the last observation, missing or stale status is never extrapolated',()=>{
  const active = report(data,now,{status:'active'}).visible;
  assert.equal(active[0].elapsed,null);
  assert.equal(active[0].label,'待確認');
  assert.equal(active[1].elapsed,3940);
  assert.equal(report(data,now+961,{status:'active'}).visible[1].elapsed,null);
  assert.equal(duration(3940),'1 小時 5 分鐘');
  assert.equal(duration(86400),'1 天');
  assert.equal(duration(0),'未滿 1 分鐘');
  assert.equal(duration(null),'待確認');
});

test('CSV reports the selected rows in Taiwan time, handles quoted fields and neutralizes formulas',()=>{
  const recovered = report(data,now,{status:'past',query:'https://sectools.tw'}).visible;
  const text = csv(recovered);
  assert.ok(text.startsWith('\uFEFF'));
  assert.equal(text.split('\r\n').length,3);
  assert.match(text,/"2026\/10\/10 01:20","2026\/10\/10 02:20","3600"/);
  assert.doesNotMatch(text,/資安新聞/);
  for (const prefix of ['=', ' ＋','-','@','\t','\r']) {
    const row = csv([{...recovered[0],title:prefix+'A,"B"'}]).split('\r\n')[1];
    assert.ok(row.startsWith('"\''+prefix+'A,""B"""'));
  }
});
