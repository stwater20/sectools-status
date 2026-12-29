'use strict';
const Monitor=(()=>{
  const groups=['news','intel','cve'], thresholds={news:12,intel:18,cve:72};
  const day=t=>Math.floor((t+28800)/86400);
  const pct=(n,d)=>d?((100*n/d>99.99&&n<d)?'99.99':(100*n/d).toFixed(2))+'%':'—';
  const stale=(at,now,gap=16*60)=>!at||!Number.isFinite(at)||now-at>gap||now+300<at;
  const states=['down','check','unknown','up'];
  function stats(rows,period,now){
    const today=day(now),start=today-period+1;
    const days=Array.from({length:period},(_,n)=>({day:start+n,count:0,failed:0,blocked:0}));
    for(const row of rows){
      for(const [d,count,failed,blocked] of row.log?.daily||[]){
        const cell=days[d-start];
        if(!cell)continue;
        cell.count+=count;cell.failed+=failed;cell.blocked+=blocked;
      }
    }
    let count=0,failed=0,blocked=0,observed=0;
    for(const cell of days){
      count+=cell.count;failed+=cell.failed;blocked+=cell.blocked;
      if(cell.count)observed++;
      cell.status=!cell.count?'unknown':!cell.failed?cell.blocked?'check':'up':cell.failed===cell.count?'down':'check';
    }
    return {days,count,failed,blocked,observed,value:pct(count-failed,count)};
  }
  function normalize(raw,services,now){
    if(raw?.schema!==1||!Array.isArray(raw.batches))throw Error('Unknown summary');
    const logs=new Map(),links=new Map(),timestamps=[];
    for(const b of raw.batches){
      if(!Number.isFinite(b?.at)||b.at>now+300||!b.sites)continue;
      timestamps.push(b.at);
      for(const [id,log] of Object.entries(b.sites)){
        if(!log||!states.includes(log.state)||!Array.isArray(log.daily)||!Array.isArray(log.events)||!Array.isArray(log.recent))continue;
        if((logs.get(id)?.at||0)<log.at)logs.set(id,log);
      }
      if(b.pipeline&&groups.includes(b.pipeline.id))links.set(b.pipeline.id,b.pipeline);
    }
    if(!timestamps.length)throw Error('Empty summary');
    const sites=services.map(item=>{
      const log=logs.get(item.id);
      return {...item,log,state:stale(log?.at,now)?'unknown':log.state};
    });
    const feeds=groups.map(id=>{
      const p=links.get(id),missing=!p||stale(p.log?.at,now)||!p.reachable;
      const expired=stale(p?.updated,now,thresholds[id]*3600);
      const sources=(p?.sources||[]).map(s=>({...s,state:missing?3:s.state||((expired||stale(s.at,now,thresholds[id]*3600))?2:0)}));
      return {id,at:p?.updated,count:p?.count,log:p?.log,missing,expired,sources,total:sources.length,good:sources.filter(s=>!s.state).length,state:missing?'unknown':expired||sources.some(s=>s.state)?'check':'up'};
    });
    const allSources=feeds.flatMap(p=>p.sources);
    const events=[];
    for(const row of [...sites,...feeds]){
      for(const [start,end] of row.log?.events||[]){
        if(end&&day(end)<day(now)-89)continue;
        events.push({start,end,id:row.id,feed:!row.name,unknown:row.state==='unknown'&&!end});
      }
    }
    events.sort((a,b)=>!!a.end-!!b.end||b.start-a.start);
    return {sites,feeds,events,allSources,total:allSources.length,good:allSources.filter(s=>!s.state).length,latest:Math.max(...timestamps),oldest:Math.min(...timestamps),
      up:sites.filter(s=>s.state==='up').length,down:sites.filter(s=>s.state==='down').length,unknown:sites.filter(s=>s.state==='unknown').length,checking:sites.filter(s=>s.state==='check').length};
  }
  function recentSlots(log,now){
    const slots=Array(24).fill(null);
    const anchor=log?.at;
    if(!anchor)return slots;
    const gaps=Math.max(0,Math.floor((now-anchor-40)/300));
    for(const item of log.recent||[]){
      const time=item[0],idx=23-gaps-Math.round((anchor-time)/300);
      if(idx>=0&&idx<24&&now-time<7200&&time<=now+300)slots[idx]=item;
    }
    return slots;
  }
  const url=id=>'https://'+(id==='root'?'':id+'.')+'sectools.tw/'+(id==='rail-api'?'health':'');
  // Match absolute links locally without retaining their path, query or credentials.
  function matchSites(sites, input){
    const raw=input.normalize('NFKC').trim().toLowerCase();
    if(/^(?:https?:\/\/|(?:[\w.-]+\.)?sectools\.tw(?:[/?#:]|$))/.test(raw)){
      try {
        const link=new URL(raw.includes('://')?raw:'https://'+raw);
        return sites.filter(s=>url(s.id).split('/')[2]===link.hostname.replace(/\.$/,''));
      }catch{return []}
    }
    const terms=raw.replaceAll('臺','台').split(/\s+/);
    return sites.filter(s=>{
      const key=(s.name+' '+s.group+' '+url(s.id).split('/')[2]).normalize('NFKC').toLowerCase().replaceAll('臺','台');
      return terms.every(t=>key.includes(t));
    });
  }
  return {matchSites,normalize,stats,day,pct,url,stale,states,thresholds,recentSlots};
})();
if(typeof module!=='undefined')module.exports=Monitor;
