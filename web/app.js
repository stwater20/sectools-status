'use strict';
(()=>{
const {services,categories}=window.catalog, M=Monitor, $=id=>document.getElementById(id);
const endpoint='https://sectools-status-monitor.54sakuramiku.workers.dev/v1/summary';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  moon:'<path d="M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z"/>',
  sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
  reload:'<path d="M20 4v6h-6m5.7-.8a8 8 0 1 0 .1 5.4"/>',
  search:'<circle cx="10" cy="10" r="6.8"/><path d="m15.5 15.5 5 5"/>',
  star:'<path d="m12 2.5 3 6.2 6.8 1-4.9 4.9 1.1 6.8-6-3.3-6 3.3 1.1-6.8-4.9-4.9 6.8-1Z"/>',
  x:'<path d="m6 6 12 12m0-12L6 18"/>',chev:'<path d="m9 6 6 6-6 6"/>',
  up:'<circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.8 5.4-6"/>',
  down:'<circle cx="12" cy="12" r="9"/><path d="M12 7.4V13m0 3.4v.1"/>',
  check:'<path d="M12 3 2 20h20L12 3Zm0 6v4m0 3.4v.1"/>',unknown:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  history:'<path d="M3 4v6h6M3.4 10A9 9 0 1 1 5 18m7-11v5l3 2"/>',
  wave:'<path d="M2 12h5l3-9 4 18 3-9h5"/>',
  main:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M7 6.5h.2M10 6.5h.2"/>',
  shield:'<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5Z"/><path d="m8.5 11.5 2.5 2.6 4.5-4.5"/>',
  map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Zm6-2v16m6-14v16"/>',
  game:'<path d="M7 6h10q3 0 4 6l1 5q0 4-4 1l-3-3H9l-3 3q-4 3-4-1l1-5q1-6 4-6Zm1 3v4m-2-2h4m6 1v.2m2-3v.2"/>',
  book:'<path d="M12 6q-4-3-10-2v14q6-1 10 2 4-3 10-2V4q-6-1-10 2Zm0 0v14"/>',
  draw:'<path d="M4 16 16 4q1.5-2 4 0t0 4L8 20l-5 1Zm10-9 4 4M4 16l4 4"/>',
  news:'<path d="M6 4h15v14q0 3-3 3H5q-3 0-3-3V8h4Zm0 0v13m4-9h7m-7 4h7m-7 4h4"/>',
  cve:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M2 12h20m-14 4h8"/>',
  intel:'<circle cx="12" cy="12" r="9"/><path d="m12 12 6-6m-1 6a5 5 0 1 1-5-5"/><circle cx="12" cy="12" r="1"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 16H3V3h13v1"/>'
};
const icon=n=>'<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+icons[n]+'</svg>';
document.querySelectorAll('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i));
const titles={news:'資安新聞',intel:'IOC 威脅指標',cve:'CVE 漏洞情報'},freq={news:'每小時',intel:'每 6 小時',cve:'每日'},units={news:'篇',intel:'筆',cve:'個 CVE'};
const labels={up:'運作正常',down:'回應異常',check:'確認中',unknown:'無法確認'};
const fmt=v=>v==null?'—':v.toLocaleString('en-US'),pad=n=>String(n).padStart(2,'0');
const local=(t,dateOnly=false)=>{
  if(!t)return '尚無紀錄';
  const d=new Date((t+28800)*1000);
  return pad(d.getUTCMonth()+1)+'/'+pad(d.getUTCDate())+(dateOnly?'':' '+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes()));
};
const now=()=>Math.floor(Date.now()/1000);
const dayText=d=>local(d*86400,true);
const since=t=>!t?'尚無紀錄':now()-t<60?'剛剛':now()-t<3600?Math.floor((now()-t)/60)+' 分鐘前':now()-t<86400?Math.floor((now()-t)/3600)+' 小時前':local(t);
const tag=(s,label=labels[s])=>`<span class="tag ${s}">${icon(s)}${label}</span>`;
const link=(id,label)=>`<a href="${M.url(id)}" rel="noopener noreferrer" target="_blank">${escape(label)}</a>`;
const domain=id=>M.url(id).split('/')[2];
const stored=(key,initial)=>{try{return JSON.parse(localStorage.getItem('status-'+key))??initial}catch{return initial}};
function save(key,value){try{localStorage.setItem('status-'+key,JSON.stringify(value));return true}catch{return false}}
const view=document.body.dataset.view||'overview';
const tabPaths={overview:'/',feeds:'/feeds/',incidents:'/incidents/',guide:'/guide/'};
const initialTab=location.hash.slice(1);
if(Object.hasOwn(tabPaths,initialTab)&&initialTab!==view){
  location.replace(tabPaths[initialTab]);
  return;
}
let data,period=30,filter='all',onlyStar=false,lastGood=null,unreachable=false,loading=false,followed=new Set(),expanded=new Set(),live=false,dialogType='',timer;
const saved=stored('follow',[]);
if(Array.isArray(saved))followed=new Set(services.filter(x=>saved.includes(x.id)).map(x=>x.id));
let dark=stored('theme',matchMedia('(prefers-color-scheme:dark)').matches);
function applyTheme(){
  document.documentElement.dataset.mode=dark?'dark':'light';
  $('theme').innerHTML=icon(dark?'sun':'moon');
  $('theme').title='切換'+(dark?'淺色':'深色')+'模式';$('theme').setAttribute('aria-label',$('theme').title);
}
applyTheme();
function notify(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2600)}
const site=id=>data.sites.find(r=>r.id===id);
const source=id=>data.feeds.find(r=>r.id===id);
const step=(id,n)=>'<strong>'+fmt(id)+'</strong><small> / '+fmt(n)+'</small>';
const rank=s=>M.states.indexOf(s.state);
function hero(){
  const {up,down,unknown,checking,total,good,sites}=data;
  const stats=M.stats(sites,period,now());
  let message='所有網站運作正常',s='up';
  if(down){message=down+' 個網站回應異常';s='down'}
  else if(checking){message=checking+' 個網站重新確認中';s='check'}
  else if(unknown){message=unknown===sites.length?'等待最新監測結果':unknown+' 個網站狀態待確認';s='unknown'}
  else if(data.feeds.some(f=>f.state!=='up')){message='部分情資更新延遲';s='check'}
  $('hero').dataset.state=s;
  $('badge').innerHTML=icon(s)+({up:'服務運作正常',down:'部分服務異常',check:'部分服務需留意',unknown:'監測資料不足'})[s];
  if(view==='overview')$('headline').textContent=message;
  const notes=[];
  if(down)notes.push(sites.filter(r=>r.state==='down').slice(0,2).map(r=>r.name).join('、')+(down>2?' 等網站':'')+' 未回傳預期頁面');
  if(data.feeds.some(f=>f.missing))notes.push('部分情資管道尚待確認');
  else if(good<total)notes.push((total-good)+' 個情資管道更新延遲');
  if(checking&&down)notes.push(checking+' 站重新確認中');
  if(unknown&&unknown<sites.length&&(down||checking))notes.push(unknown+' 站待確認');
  if(view==='overview')$('brief').textContent=unknown===sites.length?'尚未取得新的監測結果，請稍後再試。':notes.length?notes.join('，')+'。':unknown?'尚未取得新的監測結果，請稍後再試。':checking?'連續兩次檢查失敗才會記為中斷。':'所有受監測的網站均可連線，情資管道已按期更新。';
  $('siteCount').innerHTML=unknown===sites.length?'—':step(up,sites.length);
  $('feedCount').innerHTML=data.feeds.some(f=>!f.total||f.missing)?'—':step(good,total);
  $('rate').textContent=stats.value;
  $('uptimeLabel').textContent=stats.observed&&stats.observed<period?'可用率 · '+stats.observed+' 天':'近 '+period+' 天可用率';
  $('dot').className=live?'on':'';
  $('stamp').textContent=(live?'最新檢查 ':'上次紀錄 ')+local(data.latest)+'　台北時間';
  const warning=unreachable?'即時監測暫時無法連線，目前顯示上次保存的紀錄。':M.stale(data.oldest,now())?'部分檢查已超過 16 分鐘，過期的狀態會顯示為無法確認。':'';
  $('warn').hidden=!warning;$('warn').textContent=warning;
}
function bars(rows,n,interactive=false){
  const stats=M.stats(rows,n,now());
  const items=stats.days.map(d=>{
    const hint=dayText(d.day)+'　'+(d.count?M.pct(d.count-d.failed,d.count)+' · '+d.count+' 次檢查':'無有效樣本')+(d.blocked?' · '+d.blocked+' 次無法確認':'');
    return interactive?`<button class="${d.status}" aria-label="${hint}" data-hint="${hint}"></button>`:`<i class="${d.status}" title="${hint}"></i>`;
  }).join('');
  return `<span class="bars b${n}" aria-label="${n} 天內可用率 ${stats.value}">${items}</span>`;
}
function chart(rows,n){
  const stats=M.stats(rows,n,now());
  return `<div class="timeline">${bars(rows,n,true)}
    <div class="axis"><span>${dayText(stats.days[0].day)}</span><span>${stats.value}</span><span>今天</span></div>
    <div class="hintLine" aria-live="polite">有紀錄 ${stats.observed} 天，共 ${fmt(stats.count)} 次有效檢查</div></div>`;
}
const legend='<span><i class="up"></i>正常</span><span><i class="check"></i>部分異常</span><span><i class="down"></i>異常</span><span><i class="unknown"></i>無資料</span>';
const starButton=r=>`<button class="follow" data-fav="${r.id}" aria-pressed="${followed.has(r.id)}" aria-label="${followed.has(r.id)?'取消關注':'關注'}${r.name}" title="${followed.has(r.id)?'取消關注':'關注'}">${icon('star')}</button>`;
function row(r){
  const st=M.stats([r],period,now());
  return `<div class="row">${starButton(r)}<button class="site" data-site="${r.id}">
    <span class="name"><b>${r.name}</b><small>${domain(r.id)}</small></span>
    <span class="mini">${bars([r],period)}<small>${st.value}</small></span>
    ${tag(r.state)}${icon('chev')}</button></div>`;
}
function directory(){
  const q=$('search').value.trim().toLowerCase();
  const result=M.matchSites(data.sites,q).filter(s=>!onlyStar||followed.has(s.id));
  const tray=$('compareTray');
  const favorites=data.sites.filter(s=>followed.has(s.id));
  const needs=favorites.filter(s=>s.state!=='up').length;
  tray.hidden=!favorites.length;
  tray.innerHTML=favorites.length?`<div>${icon('star')}<span>關注 ${favorites.length} 站 · ${needs?`${needs} 站需留意`:'全部正常'}</span></div>
    <button data-act="compare">比較可用率 ${icon('chev')}</button>`:'';
  $('stars').title=onlyStar?'顯示所有網站':'只顯示已關注的網站';
  const up=result.filter(r=>r.state==='up').length;
  const showing=result.filter(r=>filter==='all'||(filter==='up')===(r.state==='up'));
  $('numSites').textContent=fmt(showing.length);
  $('filters').innerHTML=[['all','全部',result.length],['up','正常',up],['issue','需留意',result.length-up]].map(([key,name,count])=>`<button data-filter="${key}" aria-pressed="${filter===key}">${name}<span>${count}</span></button>`).join('');
  $('stars').setAttribute('aria-pressed',String(onlyStar));
  const force=!!q||onlyStar||filter==='issue';
  $('expand').hidden=force||!showing.length;
  $('expand').textContent=expanded.size===categories.length?'全部收合':'全部展開';
  $('groups').innerHTML=categories.map((name,i)=>{
    const all=showing.filter(r=>r.group===name).sort((a,b)=>rank(a)-rank(b));
    if(!all.length)return '';
    const open=force||expanded.has(i),n=all.filter(r=>r.state!=='up').length;
    return `<section class="group ${open?'open':''}"><h3><button class="gHead" data-group="${i}" aria-expanded="${open}" ${force?'disabled':''}>
     <svg class="scenery" aria-hidden="true"><use href="/districts.svg#district-${i}"/></svg><span class="gName"><b>${name}</b><small>${all.length} 個網站</small></span>
     <span class="strip" aria-hidden="true">${all.map(s=>`<i class="${s.state}"></i>`).join('')}</span>
     ${n?tag(all[0].state,n+' 站需留意'):tag('up','全部正常')}${force?'':icon('chev')}</button></h3>
     ${open?'<div class="children">'+all.map(row).join('')+'</div>':''}</section>`;
  }).join('')||`<div class="empty"><h3>${onlyStar&&!followed.size?'尚未關注任何網站':'沒有符合的網站'}</h3>
  <p>${onlyStar&&!followed.size?'展開分類，點選星號即可加入。':'試著換個名稱，或清除目前的條件。'}</p><button data-act="reset">查看全部網站</button></div>`;
  $('scale').innerHTML='<p>展開分類看每天的檢查結果。點選星號，便能一起比較關注網站的可用率。</p><div class="legend">'+legend+'</div>';
}
function pipelineRow(p){
  const text=p.missing?'無法確認':p.expired?'資料過期':p.state==='up'?'更新正常':'更新延遲';
  return `<button class="pipeline" data-feed="${p.id}"><span class="tile">${icon(p.id)}</span>
  <span class="name"><b>${titles[p.id]}</b><small>${p.at?feedTime(p,p.at):'尚無紀錄'}</small></span>
  <span class="feedStat ${p.state}">${p.missing?'—':p.good+' / '+p.total}<small>${text}</small></span>${icon('chev')}</button>`;
}
const feedTime=(p,n)=>!n?'尚無紀錄':p.id==='cve'?new Date(n*1000).toISOString().slice(5,10).replace('-','/')+' UTC':local(n);
function eventItem(e){
  const text=e.feed?'情資更新延遲':'回應異常';
  return `<button class="event" data-${e.feed?'feed':'site'}="${e.id}"><span class="pin ${e.end?'up':e.unknown?'unknown':e.feed?'check':'down'}"></span>
    <span><b>${e.feed?titles[e.id]:site(e.id).name} · ${text}</b>
    <small>${local(e.start)} – ${e.end?local(e.end):e.unknown?'待確認':'持續中'}</small></span>${icon('chev')}</button>`;
}
function attention(){
  const needs=data.sites.filter(s=>s.state!=='up').sort((a,b)=>rank(a)-rank(b));
  const deferred=data.feeds.filter(f=>f.state!=='up');
  const items=needs.slice(0,3).map(r=>`<button class="issue" data-site="${r.id}">${tag(r.state)}<span>${r.name}</span>${icon('chev')}</button>`).join('');
  const providers=deferred.map(p=>{
    const names=p.sources.filter(s=>s.state).map(s=>s.title);
    return `<button class="issue" data-feed="${p.id}">${tag(p.state,p.missing?'待確認':'更新延遲')}<span>${escape(p.expired||p.missing?titles[p.id]:names.slice(0,2).join('、'))}${names.length>2&&!p.missing&&!p.expired?' 等 '+names.length+' 個來源':''}</span>${icon('chev')}</button>`;
  }).join('');
  return (needs.length||deferred.length)?`<section class="card attention"><div class="cardHead"><h2>需要留意</h2>${needs.length>3?'<button data-filter="issue">查看網站</button>':''}</div>${items+providers}</section>`:'';
}
function aside(){
  $('aside').innerHTML=attention()+`<section class="card"><div class="cardHead"><h2>情資更新</h2><a href="/feeds/">查看全部 ${icon('chev')}</a></div>
    ${data.feeds.map(pipelineRow).join('')}</section>
    <section class="card"><div class="cardHead"><h2>近期事件</h2><a href="/incidents/">完整紀錄 ${icon('chev')}</a></div>
    ${data.events.slice(0,3).map(eventItem).join('')||'<p class="quiet">目前沒有已確認的事件。</p>'}</section>`;
}
function comparison(){
  const rows=data.sites.filter(s=>followed.has(s.id)).map(site=>({site,stats:M.stats([site],period,now())}));
  rows.sort((a,b)=>{
    const score=s=>s.count?(s.count-s.failed)/s.count:2;
    return score(a.stats)-score(b.stats)||rank(a.site)-rank(b.site);
  });
  show('關注網站比較',periodButtons()+`<p class="explain">依有效檢查的成功比例從低到高排列，灰色代表沒有有效樣本。點選站名看明細。</p>
    <div class="legend">${legend}</div>
    <div class="compareRows">${rows.map(({site:s,stats:t})=>`<button data-site="${s.id}" class="compareRow">
      <span><b>${escape(s.name)}</b><strong>${t.value}</strong></span>
      ${bars([s],period)}
      <span><small>有紀錄 ${t.observed} 天 · ${fmt(t.count)} 次有效檢查</small><small>${fmt(t.failed)} 次失敗</small></span>
    </button>`).join('')||'<p>展開分類並按星號，即可把網站加入比較。</p>'}</div>`);
}
function feedTable(p){
  return `<div class="pipelineList">${[...p.sources].sort((a,b)=>b.state-a.state).map(s=>{
    const status=['更新正常','擷取失敗','資料過期','無法確認'][s.state];
    return `<div class="provider"><span class="name"><b>${escape(s.title)}</b>
    <small>上次成功　${feedTime(p,s.at)}${s.date?'　資料日期 '+escape(s.date):''}</small></span>
    <span class="providerCount">${fmt(s.count)} ${p.id==='news'?'篇':'筆'}</span>${tag(s.state===0?'up':s.state===3?'unknown':'check',status)}</div>`;
  }).join('')||'<p class="quiet">尚未取得來源摘要。</p>'}</div>`;
}
function feedHeader(p){
  return `<div class="facts"><div><small>成功更新</small><b>${p.missing?'—':p.good+' / '+p.total}</b></div>
    <div><small>資料量</small><b>${fmt(p.count)} ${units[p.id]}</b></div><div><small>排程頻率</small><b>${freq[p.id]}</b></div></div>
    <p class="explain">${{news:'每小時檢查，內容未變時最多每 6 小時保存一次檢查時間。',intel:'以索引擷取時間為準。原始資料可能按月或不定期發布。',cve:'以 UTC 標示資料同步日。各清單可能涵蓋同一 CVE，總量已去重。'}[p.id]}超過 ${M.thresholds[p.id]} 小時會標為過期。</p>
    ${p.missing?'<p class="alert">目前無法取得最新資料，以下為上一次保存的摘要。</p>':''}`;
}
function feedPage(){
  const delayed=data.feeds.flatMap(p=>p.sources).filter(s=>s.state).length;
  return `<div class="titleRow"><h2>來源明細 <span>${data.total} 個來源</span></h2><button data-act="about">判讀方式</button></div>
    <div class="feedTools"><label class="search">${icon('search')}<input id="sourceQuery" type="search" placeholder="搜尋情資來源" aria-label="搜尋情資來源" maxlength="90" autocomplete="off"></label>
      <button id="sourceIssues" class="star" data-act="sourceIssues" aria-pressed="false">需留意 ${delayed}</button></div>
    <div class="feedLayout"><div class="card feedIndex">${data.feeds.map(pipelineRow).join('')}</div>
    <div id="providerGroups">${data.feeds.slice().sort((a,b)=>rank(a)-rank(b)).map(p=>`<details class="card sourceBlock" data-source="${p.id}" ${p.state!=='up'?'open':''}>
    <summary>${icon(p.id)}${titles[p.id]} ${tag(p.state,p.missing?'待確認':p.good+' / '+p.total)}${icon('chev')}</summary>
    ${feedHeader(p)}${feedTable(p)}<div class="out"><button data-feed="${p.id}">歷次同步狀態</button> ${link(p.id,'前往'+titles[p.id])}</div></details>`).join('')}
    <div id="noProviders" class="empty" hidden><p>目前沒有符合條件的來源。</p><button data-act="clearSources">查看所有來源</button></div></div></div>`;
}
let priorOpen=null;
function filterSources(){
  const query=$('sourceQuery').value.trim().normalize('NFKC').toLowerCase();
  const flagged=$('sourceIssues').getAttribute('aria-pressed')==='true';
  const groups=[...$('other').querySelectorAll('[data-source]')];
  const active=!!query||flagged;
  if(active&&!priorOpen)priorOpen=new Set(groups.filter(el=>el.open).map(el=>el.dataset.source));
  for(const group of groups){
    const id=group.dataset.source;
    let count=0;
    const rows=group.querySelectorAll('.provider');
    for(const row of rows){
      const label=(titles[id]+' '+row.querySelector('b').textContent).normalize('NFKC').toLowerCase();
      row.hidden=!label.includes(query)||(flagged&&!!row.querySelector('.tag.up'));
      if(!row.hidden)count++;
    }
    group.hidden=active&&!count;
    if(active)group.open=!!count;
    else if(priorOpen)group.open=priorOpen.has(id);
  }
  if(!active)priorOpen=null;
  $('noProviders').hidden=groups.some(el=>!el.hidden);
}
function renderFeeds(){
  const q=$('sourceQuery'), issues=$('sourceIssues');
  const value=q?.value||'', flagged=issues?.getAttribute('aria-pressed')==='true';
  const open=[...$('other').querySelectorAll('details[open]')].map(el=>el.dataset.source);
  // Do not interrupt keyboard composition, selection or typing during a refresh.
  if(q&&document.activeElement===q){
    q.onblur=()=>{q.onblur=null;setTimeout(renderFeeds,180)};return;
  }
  $('other').innerHTML=feedPage();
  $('sourceQuery').value=value;
  $('sourceIssues').setAttribute('aria-pressed',String(flagged));
  if(q)for(const el of $('other').querySelectorAll('[data-source]'))el.open=open.includes(el.dataset.source);
  filterSources();
}
function syncHistory(p){
  if(!p.log)return '';
  const expanded=$('body').querySelector('.syncHistory')?.open;
  return `<details class="syncHistory" ${expanded?'open':''}>
    <summary>查看歷次同步狀態</summary>
    <div class="titleRow"><h3>更新正常比例</h3>${periodButtons()}</div>
    ${chart([p],period)}<div class="legend">${legend}</div>
    <p class="explain">每次檢查時，所有來源都成功且在時效內才算正常。單一來源延遲就會影響這個比例，網站可用率另計。</p>
    </details>`;
}
function show(title,content){
  const panel=$('panel');
  $('dialogTitle').textContent=title;$('body').innerHTML=content;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
function popup(key){
  if(!data&&key!=='about')return;
  dialogType=key;
  const [kind,id]=key.split('/');
  if(kind==='compare'){comparison()}else if(kind==='site'&&site(id)){
    const r=site(id),stat=M.stats([r],period,now());
    const slots=M.recentSlots(r.log,now());
    const description=r.state==='down'?'已連續兩次無法取得預期回應。':r.state==='check'?'上一次檢查異常，等待下一輪確認。':r.state==='unknown'?'尚未取得有效結果，或最近的檢查已逾時。':'最近一次取得預期回應。';
    show(r.name,`<div class="topLine">${tag(r.state)}${link(id,domain(id))}</div>
      <p>${description}最近檢查　${local(r.log?.at)}</p>
      <div class="inlineActions">${starButton(r)}<button data-act="copy">${icon('copy')}複製連結</button>
      ${source(id)?`<button data-feed="${id}">查詢情資來源</button>`:''}</div>
      <h3>最近兩小時</h3><div class="trace">${slots.map(t=>{
        return `<i class="${t?['up','down','unknown'][t[1]]:'unknown'}" title="${t?local(t[0]):'無資料'}"></i>`
      }).join('')}</div>
      <p class="explain">近兩小時共 ${slots.filter(Boolean).length} 次檢查，每格約 5 分鐘。灰色表示沒有有效樣本。</p>
      <div class="titleRow"><h3>可用率</h3>${periodButtons()}</div>${chart([r],period)}
      <div class="legend">${legend}</div>
      <p class="explain">${fmt(stat.failed)} 次未取得預期回應，${fmt(stat.blocked)} 次無法確認。</p>
      <h3>近期事件</h3>${data.events.filter(e=>!e.feed&&e.id===id).map(e=>`<div class="eventLine">${tag(e.end?'up':e.unknown?'unknown':'down',e.end?'已恢復':e.unknown?'待確認':'持續中')}<span>${local(e.start)} – ${e.end?local(e.end):'尚未結束'}</span></div>`).join('')||'<p class="quiet">目前沒有已確認的中斷。</p>'}`);
  }else if(kind==='feed'&&source(id)){
    const p=source(id);
    show(titles[id]+' · 來源狀態',feedHeader(p)+`<div class="inlineActions">${link(id,'開啟網站')}<button data-act="copy">${icon('copy')}複製連結</button></div>`+syncHistory(p)+feedTable(p));
  }else if(kind==='uptime'){
    const stats=M.stats(data.sites,period,now());
    show('全站可用率',periodButtons()+chart(data.sites,period)+`<div class="legend">${legend}</div><p>近 ${period} 天有 ${fmt(stats.count-stats.failed)} 次成功檢查，${fmt(stats.failed)} 次未取得預期回應，另有 ${fmt(stats.blocked)} 次無法確認。</p><p>依所有網站的有效檢查次數計算。未觀測日期不補值，情資延遲不視為網站離線。點選色條可查看單日數字。</p>`);
  }else if(kind==='about'){
    show('監測說明',`<h3>每 5 分鐘檢查一次</h3><p>將網站分批，每分鐘由監測服務檢查一批。只檢查固定的公開 HTTPS 入口、預期的主站轉址，以及列車服務公開的健康狀態。頁面每分鐘讀取摘要。手動重新整理也只讀取已有的結果。</p>
    <h3>怎麼判斷異常？</h3><p>網站首次連線失敗會標示確認中。連續兩輪未取得預期回應才記為異常，下一次成功就標示恢復。若被存取限制攔截，或超過 16 分鐘沒有新結果，會顯示無法確認。監測的是入口回應，無法代表所有地區或每一項互動功能。</p>
    <h3>可用率與歷史紀錄</h3><p>可用率是成功次數占有效檢查次數的百分比。首次失敗也會計入。每天按台灣時間彙總，保留近 90 天及每項服務最近 50 件事件。沒有樣本的日期不計入可用率。中斷與恢復均為首次觀測時間。</p>
    <h3>情資與網站分開判讀</h3><p>摘要來自新聞、IOC 和 CVE 的公開資料。排程有時會延後。上游擷取失敗或超過各站時限，會單獨註記。上游未發布新內容和更新失敗是兩種情形。</p>
    <p><a href="/guide/">查看監測指南與完整網站清單</a></p><h3>隱私</h3><p>關注清單、插畫偏好和地標彩蛋進度只存於這個瀏覽器。插畫會讀取<a href="/guide/#riverside">中央氣象署臺北站觀測資料</a>，不需裝置定位。狀態頁不收集你在其他工具輸入的日誌、網址或檔案，也不會依訪客輸入發出檢查請求。</p>`);
  }
}
function periodButtons(){return `<div class="switch">${[7,30,90].map(n=>`<button data-period="${n}" aria-pressed="${n===period}">${n} 天</button>`).join('')}</div>`}
function openKey(k){
  if(!data&&k!=='about')return;
  history.replaceState(null,'','#'+k);popup(k);
}
function closePanel(){
  dialogType='';$('panel').close();history.replaceState(null,'',location.pathname+location.search);
}
function render(){
  if(!data)return;
  hero();
  $('dashboard').hidden=view!=='overview';
  $('other').hidden=view==='overview';
  if(view==='overview'){directory();aside()}
  else if(view==='feeds')renderFeeds();
  else if(view==='incidents')IncidentView.mount($('other'),data,now());
}
function route(){
  const hash=location.hash.slice(1);
  if(Object.hasOwn(tabPaths,hash)&&hash!==view){location.replace(tabPaths[hash]);return}
  if(!data){
    if(hash==='about')popup(hash);
    else if($('panel').open){dialogType='';$('panel').close()}
    return;
  }
  if(/^(site|feed)\/[a-z0-9-]+$/.test(hash)||['about','uptime','compare'].includes(hash)){render();popup(hash);return}
  if($('panel').open){dialogType='';$('panel').close()}
  render();
  if(!hash||hash===view)window.scrollTo(0,0);
}
function cards(){render();$('dashboard').scrollIntoView({block:'start'})}
function restoreFocus(attr,value){
  const root=$('panel').open?$('panel'):document;
  [...root.querySelectorAll('button')].find(x=>x.dataset[attr]===value)?.focus({preventScroll:true});
}
function filterBy(mode){
  if(mode==='star')onlyStar=!onlyStar;
  else filter=mode;
  directory();restoreFocus('filter',mode);
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  const d=btn.dataset;
  if(d.act==='theme'){dark=!dark;applyTheme();save('theme',dark);return}
  if(d.act==='refresh'&&view!=='guide'){refresh(true);return}
  if(d.act==='close'){closePanel();return}
  if(d.act==='about'){openKey('about');return}
  if(!data)return;
  if(d.site){openKey('site/'+d.site);return}
  if(d.feed){
    openKey('feed/'+d.feed);
    if(btn.closest('.out')){const detail=$('body').querySelector('.syncHistory');if(detail)detail.open=true}
    return;
  }
  if(d.fav){
    if(followed.has(d.fav))followed.delete(d.fav);else followed.add(d.fav);
    if(!save('follow',[...followed]))notify('僅在目前分頁儲存');
    directory();if(dialogType)popup(dialogType);restoreFocus('fav',d.fav);return;
  }
  if(d.period){
    period=Number(d.period);
    document.querySelectorAll('[data-period]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.period===d.period)));
    render();if(dialogType)popup(dialogType);restoreFocus('period',d.period);return;
  }
  if(d.filter){
    const focusIssues=btn.closest('.attention');
    if(focusIssues){onlyStar=false;$('search').value=''}
    filterBy(d.filter);
    if(focusIssues)document.querySelector('.directory').scrollIntoView({block:'start'});
    return;
  }
  if(d.group!=null){
    const i=Number(d.group);
    if(expanded.has(i))expanded.delete(i);else expanded.add(i);
    directory();restoreFocus('group',d.group);return;
  }
  switch(d.act){
    case 'sourceIssues':{
      const pressed=btn.getAttribute('aria-pressed')==='true';
      btn.setAttribute('aria-pressed',String(!pressed));filterSources();break;
    }
    case 'clearSources':$('sourceQuery').value='';$('sourceIssues').setAttribute('aria-pressed','false');filterSources();$('sourceQuery').focus();break;
    case 'compare':
    case 'uptime':openKey(d.act);break;
    case 'healthy':filter='up';onlyStar=false;$('search').value='';cards();break;
    case 'feeds':location.assign('/feeds/');break;
    case 'reset':onlyStar=false;filter='all';$('search').value='';directory();break;
    case 'expand':expanded=expanded.size===categories.length?new Set():new Set(categories.map((_,i)=>i));directory();break;
    case 'copy':{
      const child=$('body').querySelector('[data-act="copy"]');
      if(!navigator.clipboard){child.textContent='請複製網址列';break}
      navigator.clipboard.writeText(location.href).then(()=>child.textContent='已複製連結').catch(()=>child.textContent='請複製網址列');break;
    }
  }
});
for(const name of ['pointerover','focusin','click'])document.addEventListener(name,e=>{
  const b=e.target.closest('[data-hint]');if(b)b.closest('.timeline').querySelector('.hintLine').textContent=b.dataset.hint;
});
$('panel').addEventListener('cancel',e=>{e.preventDefault();closePanel()});
$('panel').addEventListener('click',e=>{
  if(e.target!==$('panel'))return;
  const b=$('panel').getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePanel();
});
$('other').addEventListener('input',e=>{if(e.target.id==='sourceQuery')filterSources()});
$('search').oninput=()=>{if(data)directory()};
$('search').addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing)return;
  const matches=$('groups').querySelectorAll('button[data-site]');
  if(matches.length===1){e.preventDefault();matches[0].click()}
});
window.addEventListener('hashchange',route);
window.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.metaKey&&!e.altKey&&!e.ctrlKey&&!document.querySelector('dialog[open]')&&view==='overview'&&e.target!==$('search')){
    e.preventDefault();$('search').focus();
  }
});
async function load(url){
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache',signal:AbortSignal.timeout(8500)});
  if(!r.ok)throw Error('Unavailable');
  const value=await r.json();M.normalize(value,services,now());return value;
}
async function refresh(manual=false){
  if(loading)return;
  loading=true;$('refresh').disabled=true;
  const first=!data;
  try{
    let next;
    try{
      next=await load(endpoint);unreachable=false;
      if(lastGood)next.batches=next.batches.map(b=>{
        const old=lastGood.batches.find(o=>o.part===b.part);
        return old&&old.at>b.at?old:b;
      });
    }
    catch{
      unreachable=true;
      if(!lastGood)next=stored('last',null);
      if(next)try{M.normalize(next,services,now())}catch{next=null}
      if(!lastGood&&(!next||M.stale(M.normalize(next,services,now()).latest,now()))){
        try{
          const initial=await load('/observation.json');
          if(!next||M.normalize(initial,services,now()).latest>M.normalize(next,services,now()).latest)next=initial;
        }catch{if(!next)throw Error('No local snapshot')}
      }
    }
    if(next){
      if(!unreachable)save('last',next);
      lastGood=next;
    }
    data=M.normalize(lastGood,services,now());live=!unreachable&&!M.stale(data.latest,now());
    if(first)route();else{
      const focus=document.activeElement;
      const ref=focus?.dataset?Object.entries(focus.dataset)[0]:null;
      render();
      if(dialogType&&dialogType!=='about'){
        const y=$('panel').scrollTop;popup(dialogType);$('panel').scrollTop=y;
      }
      if(ref&&!focus.isConnected)restoreFocus(...ref);
    }
    if(manual)notify(unreachable?'目前顯示上次紀錄':'已取得最近一次檢查結果');
  }catch(e){
    $('stamp').textContent='暫時無法讀取摘要';
    $('hero').dataset.state='unknown';
    $('warn').hidden=false;$('warn').textContent='無法讀取監測資料，請稍後重新整理。';
    if(view==='overview')$('headline').textContent='無法取得監測資料';
    if(view==='overview')$('brief').textContent='請稍後重新整理，或直接前往各服務確認。';
    $('dashboard').hidden=true;$('other').hidden=true;
  }finally{loading=false;$('refresh').disabled=false}
}
if(view==='guide'){route();return}
refresh();
setInterval(()=>{if(!document.hidden)refresh()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();
