'use strict';
const IncidentView = (() => {
  const DAY = 86400, OFFSET = 28800;
  const day = t => Math.floor((t+OFFSET)/DAY);
  const titles = {news:'資安新聞', intel:'IOC 威脅指標', cve:'CVE 漏洞情報'};
  const host = id => (id === 'root' ? '' : id+'.') + 'sectools.tw';
  const key = (id,feed) => (feed ? 'feed/' : 'site/') + id;
  const escape = text => String(text).replace(/[&<>"']/g,c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
  const stamp = t => new Date((t+OFFSET)*1000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','/');
  const short = t => stamp(t).slice(5);
  const normalize = text => text.normalize('NFKC').toLowerCase().replaceAll('臺','台').replace(/[\s._-]/g,'');
  function matches(query) {
    const term = query.normalize('NFKC').trim();
    if (/^(https?:\/\/|(?:[\w.-]+\.)?sectools\.tw(?:[/?#:]|$))/i.test(term)) {
      try {
        const url = new URL(term.includes('://') ? term : 'https://'+term);
        return row => host(row.id) === url.hostname.replace(/\.$/,'');
      } catch { /* Treat an incomplete URL as search text. */ }
    }
    const terms = term.split(/\s+/).map(normalize);
    return row => {
      const haystack = normalize([row.title,host(row.id),row.group || '',row.sourceNames || ''].join(' '));
      return terms.every(word => haystack.includes(word));
    };
  }

  // The daily rollup cannot reconstruct hourly coverage. Only use retained probe
  // times for the hourly chart, including gaps where no detail was retained.
  function distribution(rows, events, start, now, hourly) {
    const unit = hourly ? 3600 : DAY;
    const index = t => Math.floor((t+OFFSET)/unit);
    const first = index(start);
    const buckets = Array.from({length:index(now)-first+1}, (_,i) => {
      const anchor = (first+i)*unit-OFFSET;
      return {anchor, from:Math.max(start,anchor), to:Math.min(now,anchor+unit-1), sites:0, feeds:0, sampled:0};
    });
    for (const {log} of rows) {
      if (hourly) {
        const observed = new Set();
        for (const [time,status] of log?.recent || []) {
          if (time >= start && time <= now && (status === 0 || status === 1)) observed.add(index(time)-first);
        }
        for (const i of observed) buckets[i].sampled++;
      } else {
        for (const [date,count] of log?.daily || []) {
          const bucket = buckets[date-first];
          if (bucket && count>0) bucket.sampled++;
        }
      }
    }
    for (const e of events) {
      if (e.start >= start && e.start <= now) buckets[index(e.start)-first][e.feed ? 'feeds':'sites']++;
    }
    return buckets;
  }

  function report(data, now, {range='90',status='all',kind='all',query='',anchor=null} = {}) {
    const hourly = range === '24h';
    const start = hourly ? now-DAY : (day(now)-Number(range)+1)*DAY-OFFSET;
    const found = matches(query);
    const sources = new Map();
    function add(row,feed) {
      const title = feed ? titles[row.id] || row.id : row.name;
      const sourceNames = feed ? row.sources?.map(s=>s.title).join(' ') : '';
      if (found({...row,title,sourceNames})) sources.set(key(row.id,feed),{title,log:row.log});
    }
    if (kind !== 'feed') data.sites.forEach(r => add(r,false));
    if (kind !== 'site') data.feeds.forEach(r => add(r,true));
    const events = [];
    for (const e of data.events) {
      const row = sources.get(key(e.id,e.feed));
      if (!row || e.start>now || (e.end && e.end<=start)) continue;
      if ((status==='past' && !e.end) || (status==='active' && e.end)) continue;
      const last = e.end || Math.min(now,row.log?.at || 0);
      const unknown = !e.end && (e.unknown || last<e.start || now-last>960);
      events.push({...e, title:row.title, type:e.feed ? '情資延遲' : '網站異常',
        label:e.end ? '已恢復' : unknown ? '待確認' : '持續中',
        elapsed:unknown ? null : last-e.start, last, carry:e.start<start});
    }
    const buckets = distribution(sources.values(),events,start,now,hourly);
    const selected = buckets.find(b => b.anchor===anchor);
    const visible = selected ? events.filter(e=>e.start>=selected.from && e.start<=selected.to) : events;
    return {events,visible,buckets,selected,hourly,start,sourceCount:sources.size};
  }

  function duration(seconds) {
    if (seconds == null) return '待確認';
    if (seconds<60) return '未滿 1 分鐘';
    const minutes = Math.floor(seconds/60);
    const parts = [Math.floor(minutes/1440),Math.floor(minutes/60)%24,minutes%60];
    return parts.map((n,i)=>n ? n+' '+['天','小時','分鐘'][i] : '').filter(Boolean).join(' ');
  }
  function csvCell(value) {
    let text = String(value);
    if (/^\s*[+=@-]|^[\r\n\t]/.test(text.normalize('NFKC'))) text = "'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  }
  function csv(events) {
    const lines = [['服務','網域','類型','狀態','首次觀測（台北）','恢復（台北）','持續時間（秒）','計時截至（台北）']];
    for (const e of events) lines.push([e.title,host(e.id),e.type,e.label,stamp(e.start),e.end ? stamp(e.end) : '',
      e.elapsed ?? '',e.elapsed == null ? '' : stamp(e.last)]);
    return '\uFEFF'+lines.map(row => row.map(csvCell).join(',')).join('\r\n')+'\r\n';
  }
  function download(events,now) {
    const url = URL.createObjectURL(new Blob([csv(events)],{type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sectools-incidents-'+stamp(now).slice(0,10).replaceAll('/','-')+'.csv';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  const icon = d => `<svg aria-hidden="true" class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const search = icon('<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>');
  const arrow = icon('<path d="m9 6 6 6-6 6"/>');
  const save = icon('<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>');
  const template = `
    <div class="ir-title"><h2>事件紀錄</h2>
      <div class="switch" role="group" aria-label="查詢期間">
        <button data-ir-range="24h">24 小時</button><button data-ir-range="7">7 天</button>
        <button data-ir-range="30">30 天</button><button data-ir-range="90">90 天</button>
      </div>
    </div>
    <div class="ir-toolbar">
      <label class="search">${search}<input type="search" aria-label="搜尋事件" placeholder="搜尋網站、情資來源或網域" autocomplete="off" maxlength="140" spellcheck="false"></label>
      <select aria-label="事件類型"><option value="all">所有類型</option><option value="site">網站異常</option><option value="feed">情資延遲</option></select>
      <div class="ir-filters" role="group" aria-label="事件狀態">
        <button data-ir-status="all">全部</button><button data-ir-status="active">未結束</button><button data-ir-status="past">已恢復</button>
      </div>
    </div>
    <section class="ir-plot card" aria-label="事件分布">
      <div class="ir-legend"><h3>新增事件</h3><span>網站異常</span><span>情資延遲</span><span>缺少樣本</span></div>
      <div class="ir-graph" role="group" aria-label="點選時段篩選新增事件，方向鍵可切換時段"></div>
      <div class="ir-axis"></div>
      <div class="ir-tip"></div>
      <label class="ir-picker">新增時段<select aria-label="選擇新增事件的時段"></select></label>
    </section>
    <div class="ir-summary">
      <h3 class="ir-count" role="status"></h3><button class="ir-clear" hidden></button>
      <button class="ir-save">${save}匯出 CSV</button>
    </div>
    <div class="ir-list card"></div>
    <button class="ir-more" hidden></button>
    <details class="ir-notes"><summary>事件期間與資料限制</summary>
      <p>時間採台北時間。近 24 小時依現在往前推算，其餘期間包含今天。清單納入期間開始前發生、期間內仍未恢復或狀態待確認的事件。點選圖上的時段，可只看當時新增的事件。</p>
      <p>持續時間從首次觀測到異常算到恢復，未結束則算到最近檢查。缺少最新結果時標為待確認。事件時間受檢查間隔影響，與實際中斷時間可能有落差。</p>
      <p>搜尋情資來源名稱會顯示所屬管道的歷史事件。事件紀錄只保存整個管道的狀態，無法認定是哪個來源造成延遲。</p>
      <p>每項服務最多保留 50 件事件。斜紋表示缺少有效檢查樣本，灰色短線表示有樣本但沒有符合篩選的新增事件。只有近兩小時保留逐次檢查，較早的時段仍能顯示已記錄的事件。</p>
    </details>`;

  function bucketText(b,hourly,count) {
    const label = hourly ? short(b.from)+'–'+short(b.to).slice(6) : short(b.from).slice(0,5);
    const coverage = b.sampled ? `${b.sampled} / ${count} 項有樣本` : '缺少逐'+(hourly?'時':'日')+'樣本';
    const detail = b.sites+b.feeds || b.sampled ? '網站 '+b.sites+' 件 · 情資 '+b.feeds+' 件' : '';
    return [label,detail,coverage].filter(Boolean).join('　');
  }
  function plot(b,max,i,r) {
    const height = n => n*60/max;
    const top = 64-height(b.sites+b.feeds);
    const bars = b.sites+b.feeds ?
      `<svg aria-hidden="true" viewBox="0 0 10 64" preserveAspectRatio="none">
        <rect width="10" y="${top}" height="${height(b.feeds)}" class="ir-feed"/>
        <rect width="10" y="${64-height(b.sites)}" height="${height(b.sites)}" class="ir-site"/>
       </svg>` : '';
    const selected = b===r.selected;
    const tab = selected || (!r.selected && i===r.buckets.length-1);
    return `<button data-ir-bin="${i}" class="${!b.sampled && !bars?'ir-missing':''}" aria-pressed="${selected}"
      tabindex="${tab?0:-1}" aria-label="${bucketText(b,r.hourly,r.sourceCount)}">${bars}</button>`;
  }
  function item(e) {
    const color = e.end ? 'up' : e.elapsed==null ? 'unknown' : e.feed ? 'check' : 'down';
    const end = e.end ? short(e.end).slice(day(e.end)===day(e.start)?6:0) : '尚未結束';
    return `<button class="ir-row" data-${e.feed?'feed':'site'}="${escape(e.id)}" data-ir-key="${e.start}">
      <span class="ir-name"><b>${escape(e.title)}</b><small>${e.type} · ${escape(host(e.id))}</small></span>
      <span class="ir-times">${short(e.start)} – ${end}</span>
      <span class="ir-duration">${e.elapsed==null?'—':duration(e.elapsed)}</span>
      <span class="tag ${color}"><i class="pin ${color}"></i>${e.label}</span>${arrow}</button>`;
  }
  const instances = new WeakMap();
  function mount(root, data, now) {
    let ui = instances.get(root);
    if (!ui || ui.shell.parentElement!==root) {
      ui = create(root);
      instances.set(root,ui);
    }
    ui.update(data,now);
  }
  function create(root) {
    const shell = document.createElement('section');
    shell.className = 'ir';
    shell.innerHTML = template;
    root.replaceChildren(shell);
    const $ = s => shell.querySelector(s);
    const input = $('input'), type = $('select'), graph = $('.ir-graph'), list = $('.ir-list');
    const picker = $('.ir-picker select');
    const filters = {range:'7',status:'all',kind:'all',query:'',anchor:null};
    const pageSize = 30;
    let data, now, result, composing=false, limit=pageSize;
    function render() {
      result = report(data,now,filters);
      const {events,visible,buckets,selected,hourly} = result;
      filters.anchor = selected?.anchor ?? null;
      for (const button of shell.querySelectorAll('[data-ir-range],[data-ir-status]')) {
        button.setAttribute('aria-pressed',String(button.dataset.irRange===filters.range || button.dataset.irStatus===filters.status));
      }
      const max = Math.max(1,...buckets.map(b=>b.sites+b.feeds));
      const focused = document.activeElement;
      const activeBin = focused?.dataset.irBin;
      graph.innerHTML = buckets.map((b,i)=>plot(b,max,i,result)).join('');
      if (document.activeElement !== picker || !picker.options.length) {
        picker.replaceChildren(new Option('全部時段',''));
        for (const b of [...buckets].reverse()) {
          const label = hourly ? short(b.from)+'–'+short(b.to).slice(6) : short(b.from).slice(0,5);
          const count = b.sites+b.feeds;
          const info = count || b.sampled ? count+' 件' : '缺少樣本';
          picker.add(new Option(label+' · '+info,String(b.anchor)));
        }
      }
      picker.value = selected ? String(selected.anchor) : '';
      $('.ir-axis').textContent = '';
      for (const label of [hourly?short(result.start):short(result.start).slice(0,5),'現在']) {
        const span = document.createElement('span');
        span.textContent = label;
        $('.ir-axis').append(span);
      }
      const carry = events.filter(e=>e.carry).length;
      const prompt = !result.sourceCount ? '找不到符合條件的監測項目。' :
        !events.length && !buckets.some(b=>b.sampled) ? '這段期間沒有可用的檢查樣本。' :
        `期間內新增 ${events.length-carry} 件${carry?'，另有 '+carry+' 件跨期事件':''}。點選圖表可篩選時段。`;
      $('.ir-tip').textContent = selected ? bucketText(selected,hourly,result.sourceCount) : prompt;
      $('.ir-count').textContent = `${selected?'該時段新增':'符合條件'} ${visible.length} 件`;
      $('.ir-clear').hidden = !selected;
      $('.ir-clear').textContent = selected ? (hourly?short(selected.from):short(selected.from).slice(0,5))+' ×' : '';
      $('.ir-clear').setAttribute('aria-label','取消時段篩選');
      $('.ir-save').disabled = !visible.length;
      list.innerHTML = visible.slice(0,limit).map(item).join('') ||
        `<div class="ir-empty"><b>${!result.sourceCount ? '找不到相符的監測項目' :
          (selected ? selected.sampled : buckets.some(b=>b.sampled)) ? '沒有符合條件的事件紀錄' : '缺少有效樣本，無法確認該時段狀態'}</b>
          <button class="ir-reset">查看近 90 天全部事件</button></div>`;
      $('.ir-more').hidden = visible.length<=limit;
      $('.ir-more').textContent = '顯示更多事件（剩餘 '+Math.max(0,visible.length-limit)+' 件）';
      if (activeBin!=null && !focused.isConnected) {
        (graph.children[activeBin]||graph.lastElementChild).focus({preventScroll:true});
      }
      if (focused?.dataset.irKey && !focused.isConnected) {
        const same = [...list.children].find(b=>b.dataset.irKey===focused.dataset.irKey &&
          b.dataset.site===focused.dataset.site && b.dataset.feed===focused.dataset.feed);
        (same||input).focus({preventScroll:true});
      }
    }
    function change(update) {
      limit = pageSize;
      Object.assign(filters,{anchor:null},update);
      render();
    }
    input.addEventListener('compositionstart',()=>{composing=true});
    input.addEventListener('compositionend',()=>{composing=false;change({query:input.value})});
    input.addEventListener('input',()=>{if (!composing) change({query:input.value})});
    picker.addEventListener('change',()=>change({anchor:picker.value ? Number(picker.value) : null}));
    type.addEventListener('change',()=>change({kind:type.value}));
    for (const name of ['pointerover','focusin']) graph.addEventListener(name,e=>{
      const bar = e.target.closest('button');
      if (bar) $('.ir-tip').textContent = bar.getAttribute('aria-label');
    });
    graph.addEventListener('keydown',e=>{
      const index = Number(e.target.dataset.irBin);
      const next = {ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:graph.children.length-1}[e.key];
      if (!Number.isInteger(next)) return;
      e.preventDefault();
      if (graph.children[next]) {
        e.target.tabIndex=-1;
        graph.children[next].tabIndex=0;
        graph.children[next].focus();
      }
    });
    shell.addEventListener('click',e=>{
      const button = e.target.closest('button');
      if (!button) return;
      const {irBin,irStatus,irRange} = button.dataset;
      if (irBin!=null) {
        const b = result.buckets[irBin];
        change({anchor:b===result.selected ? null : b.anchor});
      } else if (irStatus) change({status:irStatus});
      else if (irRange) change({range:irRange});
      else if (button.matches('.ir-clear')) {change({});graph.querySelector('[tabindex="0"]').focus({preventScroll:true})}
      else if (button.matches('.ir-save')) download(result.visible,now);
      else if (button.matches('.ir-more')) {
        const previous = limit;
        limit+=pageSize;
        render();
        list.children[previous]?.focus({preventScroll:true});
      } else if (button.matches('.ir-reset')) {
        input.value='';
        type.value='all';
        change({kind:'all',query:'',range:'90',status:'all'});
        input.focus();
      }
    });
    return {shell,update(next,time){data=next;now=time;if (!composing) render()}};
  }
  return {mount,report,csv,duration};
})();
if (typeof window!=='undefined') window.IncidentView=IncidentView;
if (typeof module!=='undefined') module.exports=IncidentView;
