// SecTools Status. The fixed inventory is compiled from catalog.tsv.
// Only the timer probes. A public request can only read a saved summary.
const SITES = 'root tools osint research www data status cve news intel logs bosucall password infosec-quotes misp-zh octi-zh taiwan-security-deadlines footprint fact cyber-detective gacha-sho ais3-2026 train rail-api taxi tpe-trash-countdown ntpc-trash-countdown oil-price typhoon central-mountain-range taiwan-holiday-countdown taiwan-view trend election stockcoaster wows ship airplane car tesla-roadster fines aquarium breakfast beef-noodle-4am coffee evo marble-run type gold-hand-training attention button agent-lab algorithm citation dualread exam misleading packet outage paper-playground cant-write-my-paper still-under-review we-are-pleased-to-inform-you we-regret-to-inform-you thesis-defense-survival mmhone bookmark-atlas city-soundscape discharge five-hour-temple hair life-paths mouse parallel rhythm-line sign storage street subscription sunlight timezone will-it-fit seating-map wedding-planner wedding-venues'.split(' ');
// Each site keeps its D1 partition when another site is retired or reordered.
const PARTS = '0123401234012340123401230123401234012340123401234012340123401234012340123401234012340';
const BATCHES=5;
const GROUPS=['news','intel','cve'];
const LIMITS={cve:72,news:12,intel:18};
const LABELS={npa:'警政署 165',adi:'數位產業署',eset:'ESET 檔案雜湊',ipsum:'IPsum',phish:'PhishIndex 網域',logger:'PhishIndex IP 記錄',short:'PhishIndex 短網址'};
const SCHEMA='CREATE TABLE IF NOT EXISTS snapshots (part INTEGER PRIMARY KEY, stamp INTEGER NOT NULL, payload TEXT NOT NULL)';
const domain=id=>'https://'+(id==='root'?'':id+'.')+'sectools.tw/';
const day=t=>Math.floor((t+28800)/86400);
const epoch=v=>typeof v==='number'?v:Math.floor(Date.parse(v)/1000);
const fresh=(v,now,key)=>Number.isFinite(v)&&v>0&&v<=now+300&&now-v<LIMITS[key]*3600;
const asset=id=>domain(id)+(id==='intel'?'data/meta.json?v=2':'data/health.json');
async function get(url,method,read){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8500);
  try{
    const res=await fetch(url,{method,signal:ctrl.signal,redirect:'manual',headers:{'User-Agent':'SecTools-Status/1.0 (+https://status.sectools.tw/)','Accept':method==='HEAD'?'text/html,*/*;q=0.8':'application/json'}});
    return await read(res);
  }finally{clearTimeout(timer)}
}
async function small(res){
  if(!res.ok||!res.body||!res.headers.get('content-type')?.includes('json'))throw Error('No metadata');
  const reader=res.body.getReader(), decoder=new TextDecoder();
  let size=0, body='';
  try{for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    if((size+=value.length)>24000)throw Error('Large response');
    body+=decoder.decode(value,{stream:true});
  }}finally{await reader.cancel().catch(()=>{})}
  return JSON.parse(body+decoder.decode());
}
async function check(id){
  // 0 healthy, 1 failed, 2 blocked or unmeasurable. Never follow redirects.
  try{
    if(id==='rail-api')return await get(domain(id)+'health','GET',async r=>{
      const data=await small(r);
      return data.ok===true&&data.configured===true?0:1;
    });
    return await get(domain(id),'HEAD',r=>{
      if(r.headers.get('cf-mitigated')==='challenge'||[401,403,429].includes(r.status))return 2;
      if(id==='www')return [301,302,307,308].includes(r.status)&&r.headers.get('location')===domain('root')?0:1;
      return r.ok&&r.headers.get('content-type')?.includes('text/html')?0:1;
    });
  }catch{return 1}
}
function feed(id,doc,now){
  const updated=epoch(doc.updated);
  const rows=id==='intel'?Object.entries(doc.feeds).map(([key,f])=>[key,LABELS[key],f.ok,f.checked,f.count,f.detail?.last]):doc.sources;
  const min={news:20,intel:7,cve:5}[id];
  if(!Number.isFinite(updated)||!Number.isInteger(doc.count)||doc.count<1||!Array.isArray(rows)||rows.length<min||rows.length>80)throw Error('Invalid summary');
  const seen=new Set();
  const sources=rows.map(([key,title,ok,checked,count,date])=>{
    if(typeof title!=='string'||title.length>60||!title||!/^[-a-z0-9_]{1,24}$/.test(key)||seen.has(key)||typeof ok!=='boolean'||!Number.isInteger(count)||count<0)throw Error('Invalid feed');
    seen.add(key);
    const at=epoch(checked);
    const state=!ok?1:!fresh(at,now,id)||key==='epss'&&!fresh(epoch(date),now,id)?2:0;
    return {key,title,state,at:Number.isFinite(at)?at:null,count,date:/^\d{4}-\d\d(-\d\d)?$/.test(date)?date:null};
  });
  return {id,updated,count:doc.count,sources,ok:fresh(updated,now,id)&&sources.every(s=>!s.state)};
}
function record(prev,result,now,isFeed=false){
  let s=prev||{daily:[],recent:[],events:[],first:now};
  if(s.at>=now)return s;
  const today=day(now);
  s.daily=s.daily.filter(r=>r[0]>today-90);
  if(s.daily.at(-1)?.[0]!==today)s.daily.push([today,0,0,0]);
  const d=s.daily.at(-1);
  // A blocked probe is a gap, never a positive availability sample.
  if(result===2){d[3]++}else{d[1]++;if(result===1)d[2]++}
  const missed=result===1;
  const sequence=missed&&s.last===1&&now-s.at<=750;
  const event=s.events.find(e=>!e[1]);
  if(missed){
    if(!event&&(isFeed||sequence))s.events.unshift([isFeed?now:s.at,0]);
    s.state=event||isFeed||sequence?'down':'check';
  }else{
    if(!result&&event)event[1]=now;
    s.state=result===2?'unknown':'up';
  }
  s.events=s.events.filter(e=>!e[1]||day(e[1])>today-90).slice(0,50);
  s.recent.push([now,result]);
  s.recent=s.recent.filter(v=>now-v[0]<7200).slice(-24);
  s.at=now;s.last=result;
  return s;
}
async function sample(part,previous,now){
  const sites={}, rows=SITES.filter((_,i)=>Number(PARTS[i])===part);
  let pos=0;
  async function run(){
    while(pos<rows.length){
      const id=rows[pos++];
      sites[id]=record(previous?.sites?.[id],await check(id),now);
    }
  }
  const pool=Array.from({length:5},run);
  const id=GROUPS[part];
  let pipeline;
  if(id){
    try{
      const f=await get(asset(id),'GET',async r=>feed(id,await small(r),now));
      pipeline={...f,reachable:true};
    }catch{
      pipeline={id,...previous?.pipeline,reachable:false,ok:false};
    }
    pipeline.log=record(previous?.pipeline?.log,pipeline.ok?0:1,now,true);
  }
  await Promise.all(pool);
  return {part,at:now,sites,pipeline};
}
async function scheduled(event,env){
  const now=Math.floor(Date.now()/1000);
  const part=Math.floor(event.scheduledTime/60000)%BATCHES;
  let old;
  try{old=await env.HEALTH.prepare('SELECT payload FROM snapshots WHERE part=?').bind(part).first('payload')}
  catch(e){
    if(!String(e).includes('no such table'))throw e;
    await env.HEALTH.prepare(SCHEMA).run();
  }
  const previous=old?JSON.parse(old):null;
  if(previous?.at>=now-120)return;
  const data=await sample(part,previous,now);
  await env.HEALTH.prepare('INSERT INTO snapshots(part,stamp,payload) VALUES (?,?,?) ON CONFLICT(part) DO UPDATE SET stamp=excluded.stamp,payload=excluded.payload WHERE excluded.stamp > snapshots.stamp').bind(part,now,JSON.stringify(data)).run();
}
const headers={'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'https://status.sectools.tw','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'Cache-Control':'public, max-age=45'};
async function read(request,env,ctx){
  const url=new URL(request.url);
  if(request.method!=='GET'||url.pathname!=='/v1/summary'||url.search)return new Response('Not found',{status:404});
  try{
    const cache=Reflect.get(globalThis,'caches')?.default;
    const key=new Request(url.origin+'/v1/summary');
    const cached=cache&&await cache.match(key);
    if(cached)return cached;
    const {results}=await env.HEALTH.prepare('SELECT payload FROM snapshots ORDER BY part').all();
    const body='{"schema":1,"batches":['+results.map(r=>r.payload).join(',')+']}';
    const response=new Response(body,{headers});
    if(cache&&results.length)ctx.waitUntil(cache.put(key,response.clone()));
    return response;
  }catch{return new Response('{"error":"unavailable"}',{status:503,headers:{...headers,'Cache-Control':'no-store'}})}
}
export {SITES,PARTS,record,check,feed,sample,day,scheduled,read};
export default {scheduled,fetch:read};
